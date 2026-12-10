import { num } from './svg';
import { IconError, type IconDoc, type IconNode, type Mode, type Pair, type Style } from './types';
import { validate } from './validate';
import { parseXml, type XmlElement } from './xml';

export interface ImportOptions {
  name: string;
  /** Default: `micro` for a view box up to 64, `app` above. */
  mode?: Mode;
  /** Side of the view box the icon is drawn into; the drawing is scaled to it. Default: the side of the SVG's view box. */
  size?: number;
  /** The colours of a pack: a colour of the SVG equal to one of them is written as its `$name`. */
  palette?: Record<string, string>;
  /** The style of a pack: what the SVG sets the same way on its root is left for the pack to give. */
  style?: Style;
}

export interface Imported {
  doc: IconDoc;
  /** What the SVG holds that an icon cannot, left out, one line each. */
  dropped: string[];
}

const SKIPPED = new Set(['title', 'desc', 'metadata']);
const PAINT_ATTRS: Record<string, keyof Style | 'opacity'> = {
  fill: 'fill',
  stroke: 'stroke',
  'stroke-width': 'strokeWidth',
  'stroke-linecap': 'linecap',
  'stroke-linejoin': 'linejoin',
  'fill-rule': 'fillRule',
  opacity: 'opacity',
};
const GEOMETRY: Record<string, string[]> = {
  path: ['d'],
  rect: ['x', 'y', 'width', 'height', 'rx'],
  circle: ['cx', 'cy', 'r'],
  ellipse: ['cx', 'cy', 'rx', 'ry'],
  line: ['x1', 'y1', 'x2', 'y2'],
};

interface Context {
  ids: Set<string>;
  dropped: string[];
  palette: Record<string, string>;
}

function fail(message: string): never {
  throw new IconError('bad_svg', message);
}

/** The attributes of an element with its `style` declarations folded in: they win, as in a browser. */
function declared(element: XmlElement): Record<string, string> {
  const out = { ...element.attrs };
  for (const part of (element.attrs.style ?? '').split(';')) {
    const [key, ...rest] = part.split(':');
    if (key?.trim() && rest.length > 0) out[key.trim()] = rest.join(':').trim();
  }
  return out;
}

function number(value: string | undefined, what: string): number | undefined {
  if (value === undefined) return undefined;
  if (/%$/.test(value.trim())) fail(`${what} is a percentage; only plain numbers are read.`);
  const parsed = parseFloat(value);
  if (!Number.isFinite(parsed)) fail(`${what} is not a number: "${value}".`);
  return parsed;
}

function colourOf(value: string, ctx: Context): string {
  const name = Object.keys(ctx.palette).find((key) => ctx.palette[key]!.toLowerCase() === value.toLowerCase());
  return name === undefined ? value : `$${name}`;
}

function paintOf(attrs: Record<string, string>, ctx: Context, where: string): Style & { opacity?: number } {
  const out: Record<string, unknown> = {};
  for (const [attr, field] of Object.entries(PAINT_ATTRS)) {
    const value = attrs[attr];
    if (value === undefined) continue;
    if (field === 'strokeWidth' || field === 'opacity') out[field] = number(value, `${where} ${attr}`);
    else if (field === 'fill' || field === 'stroke') out[field] = colourOf(value, ctx);
    else out[field] = value;
  }
  for (const attr of ['fill-opacity', 'stroke-opacity', 'stroke-dasharray', 'clip-path', 'mask', 'filter']) {
    if (attrs[attr] !== undefined) ctx.dropped.push(`${where}: ${attr} is not read`);
  }
  return out as Style & { opacity?: number };
}

/** An id the document accepts and has not used yet: the SVG's own when it can be made one, else the tag and a number. */
function idOf(element: XmlElement, ctx: Context): string {
  const own = (element.attrs.id ?? '').toLowerCase().replace(/[^a-z0-9-]+/g, '-').replace(/^[^a-z]+|-+$/g, '');
  const base = own || (element.tag === 'g' ? 'group' : element.tag);
  let id = base;
  for (let n = 2; ctx.ids.has(id); n += 1) id = `${base}-${n}`;
  ctx.ids.add(id);
  return id;
}

type Step = Pick<IconNode, 'translate' | 'rotate' | 'scale' | 'origin'>;

/** Each function of a `transform` as the moves a node can make. Skew, matrices and stretching on one axis cannot be. */
function steps(transform: string | undefined, where: string): Step[] {
  if (transform === undefined) return [];
  return [...transform.matchAll(/([a-zA-Z]+)\s*\(([^)]*)\)/g)].map(([, fn, list]) => {
    const n = list!.split(/[\s,]+/).filter(Boolean).map(Number);
    if (fn === 'translate') return { translate: [n[0] ?? 0, n[1] ?? 0] as Pair };
    if (fn === 'rotate') return { rotate: n[0] ?? 0, origin: [n[1] ?? 0, n[2] ?? 0] as Pair };
    if (fn === 'scale' && (n[1] === undefined || n[1] === n[0])) return { scale: n[0] ?? 1, origin: [0, 0] as Pair };
    return fail(`${where}: transform "${fn}(${list})" cannot be imported; only translate, rotate and an even scale.`);
  });
}

function shapeOf(element: XmlElement, attrs: Record<string, string>, id: string): IconNode {
  const where = `<${element.tag} id="${id}">`;
  if (element.tag === 'polyline' || element.tag === 'polygon') {
    const n = (attrs.points ?? '').trim().split(/[\s,]+/).filter(Boolean);
    if (n.length < 4 || n.length % 2 === 1) fail(`${where}: points must hold pairs of numbers.`);
    const pairs = Array.from({ length: n.length / 2 }, (_, i) => `${num(Number(n[2 * i]))} ${num(Number(n[2 * i + 1]))}`);
    return { type: 'path', id, d: `M${pairs.join(' L')}${element.tag === 'polygon' ? ' Z' : ''}` };
  }
  const node: Record<string, unknown> = { type: element.tag, id };
  for (const field of GEOMETRY[element.tag]!) {
    if (field === 'd') node.d = attrs.d ?? '';
    else node[field] = number(attrs[field], `${where} ${field}`) ?? (field === 'rx' ? undefined : 0);
  }
  if (node.rx === undefined) delete node.rx;
  return node as unknown as IconNode;
}

function nodeOf(element: XmlElement, ctx: Context): IconNode[] {
  if (SKIPPED.has(element.tag)) return [];
  const isShape = element.tag in GEOMETRY || element.tag === 'polyline' || element.tag === 'polygon';
  if (!isShape && element.tag !== 'g') {
    ctx.dropped.push(`<${element.tag}> is not an icon shape: left out`);
    return [];
  }
  const attrs = declared(element);
  if (attrs.display === 'none' || attrs.visibility === 'hidden') return [];
  const id = idOf(element, ctx);
  const own = paintOf(attrs, ctx, `<${element.tag} id="${id}">`);
  const node: IconNode =
    element.tag === 'g' ? { type: 'group', id, children: element.children.flatMap((child) => nodeOf(child, ctx)) } : shapeOf(element, attrs, id);
  Object.assign(node, own);
  const moves = steps(attrs.transform, `<${element.tag} id="${id}">`);
  if (moves.length === 0) return [node];
  if (moves.length === 1) return [Object.assign(node, moves[0])];
  // Several moves: one group each, the first outermost, as SVG applies them.
  return [moves.reduceRight<IconNode>((inner, move) => ({ type: 'group', id: idOf({ tag: 'g', attrs: {}, children: [] }, ctx), children: [inner], ...move }), node)];
}

function viewBoxOf(svg: XmlElement): [number, number, number, number] {
  const box = (svg.attrs.viewBox ?? '').trim().split(/[\s,]+/).map(Number);
  if (box.length === 4 && box.every(Number.isFinite) && box[2]! > 0 && box[3]! > 0) return box as [number, number, number, number];
  const [w, h] = [number(svg.attrs.width, 'width'), number(svg.attrs.height, 'height')];
  if (w && h) return [0, 0, w, h];
  return fail('The SVG has no view box, and no width and height to make one.');
}

/** The root's style, without what the pack already gives the same way. */
function rootStyle(svg: XmlElement, ctx: Context, style: Style): Style | undefined {
  const { opacity, ...own } = paintOf(declared(svg), ctx, '<svg>');
  if (opacity !== undefined) ctx.dropped.push('<svg>: opacity is not read');
  for (const key of Object.keys(own) as (keyof Style)[]) if (own[key] === style[key]) delete own[key];
  return Object.keys(own).length > 0 ? own : undefined;
}

/**
 * An icon document from an SVG: its shapes, groups, paint and simple transforms, ready to animate. Fitted into a
 * square view box of `size`, centred. Throws on what cannot be read; what it leaves out is listed in `dropped`.
 */
export function importSvg(source: string, options: ImportOptions): Imported {
  if (source.length > 200_000) fail('The SVG is over 200 KB: an icon is far smaller.');
  const svg = parseXml(source);
  const [mx, my, w, h] = viewBoxOf(svg);
  const ctx: Context = { ids: new Set(), dropped: [], palette: options.palette ?? {} };
  const side = Math.max(w, h);
  const size = options.size ?? side;
  const defaults = rootStyle(svg, ctx, options.style ?? {});
  let nodes = svg.children.flatMap((child) => nodeOf(child, ctx));
  const scale = size / side;
  const shift: Pair = [(side - w) / 2 - mx, (side - h) / 2 - my];
  if (scale !== 1 || shift[0] !== 0 || shift[1] !== 0) {
    const id = idOf({ tag: 'g', attrs: { id: 'drawing' }, children: [] }, ctx);
    nodes = [{ type: 'group', id, children: nodes, origin: [0, 0], ...(scale === 1 ? {} : { scale }), translate: [shift[0] * scale, shift[1] * scale] }];
  }
  if (nodes.length === 0) fail('The SVG has no shape an icon can hold.');
  const doc: IconDoc = { version: 1, name: options.name, mode: options.mode ?? (size <= 64 ? 'micro' : 'app'), size, nodes, clips: [] };
  if (defaults) doc.defaults = defaults;
  validate(doc);
  return { doc, dropped: ctx.dropped };
}
