import { attrs, esc, num, toSvg } from './svg';
import type { IconDoc } from './types';

export interface ReviewOptions {
  /** The sizes, in CSS pixels, each icon is shown at beside its name. Default 16, 20, 24. */
  sizes?: number[];
  /** How many device pixels per CSS pixel the picture is drawn at. Default 2. */
  density?: number;
}

/** Light and dark surfaces, with the text colour an interface would use on each. */
export const THEMES = [
  { name: 'light', paper: '#ffffff', ink: '#1d2026', quiet: '#6b7280' },
  { name: 'dark', paper: '#15171c', ink: '#e6e7eb', quiet: '#8b919d' },
] as const;

const FONT = "system-ui,'Segoe UI',Roboto,sans-serif";
const GAP = 12;
/** The blur of the squinted row, in CSS pixels. */
const BLUR = 0.9;

/** An icon drawn into a square of `side` CSS pixels at (x, y). */
function place(doc: IconDoc, x: number, y: number, side: number, filter?: string): string {
  return `<g${attrs([['transform', `translate(${num(x)} ${num(y)}) scale(${num(side / doc.size)})`], ['filter', filter && 'url(#ni-review-squint)']])}>${toSvg(doc)}</g>`;
}

interface Layout {
  sizes: number[];
  /** Room for a name beside an icon. */
  label: number;
  big: number;
  row: number;
  family: number;
  width: number;
  height: number;
  columns: number;
}

function layout(docs: IconDoc[], sizes: number[]): Layout {
  const big = Math.max(...sizes);
  const columns = Math.min(docs.length, 12);
  const familyRows = Math.ceil(docs.length / columns);
  const family = familyRows * (big + GAP);
  const row = big + 10;
  // A letter of the name is about half its font size wide; the font is 0.8 of the icon.
  const label = Math.min(240, Math.max(60, Math.max(...docs.map((doc) => doc.name.length)) * big * 0.45));
  const width = Math.max(sizes.length * (label + big + GAP), columns * (big + GAP)) + 2 * GAP;
  // The family row, the same row squinted, then one line per icon.
  const height = GAP + 2 * (family + 18) + docs.length * row + 18 + GAP;
  return { sizes, label, big, row, family, width, height, columns };
}

function familyRow(docs: IconDoc[], at: Layout, y: number, squint: boolean): string {
  return docs
    .map((doc, index) => {
      const x = GAP + (index % at.columns) * (at.big + GAP);
      const top = y + Math.floor(index / at.columns) * (at.big + GAP);
      return place(doc, x, top, at.big, squint ? 'squint' : undefined);
    })
    .join('');
}

function panel(docs: IconDoc[], at: Layout, theme: (typeof THEMES)[number], left: number): string {
  const text = (x: number, y: number, size: number, value: string, colour: string): string =>
    `<text${attrs([['x', x], ['y', y], ['font-size', size], ['fill', colour]])}>${esc(value)}</text>`;
  let y = GAP;
  const out = [`<rect${attrs([['x', left], ['width', at.width], ['height', at.height], ['fill', theme.paper]])}/>`];
  out.push(text(left + GAP, y + 10, 11, `${theme.name} · family at ${at.big} px`, theme.quiet));
  y += 18;
  out.push(`<g transform="translate(${left} 0)">${familyRow(docs, at, y, false)}</g>`);
  y += at.family;
  out.push(text(left + GAP, y + 10, 11, 'squint (blurred): even weight reads as an even grey', theme.quiet));
  y += 18;
  out.push(`<g transform="translate(${left} 0)">${familyRow(docs, at, y, true)}</g>`);
  y += at.family;
  out.push(text(left + GAP, y + 10, 11, `each icon beside its name, at ${at.sizes.join(', ')} px`, theme.quiet));
  y += 18;
  for (const doc of docs) {
    at.sizes.forEach((size, column) => {
      const x = left + GAP + column * (at.label + at.big + GAP);
      const middle = y + at.big / 2;
      out.push(place(doc, x, middle - size / 2, size));
      // Text a little smaller than the icon, the way a label sits beside it in a toolbar or a menu.
      out.push(text(x + size + 6, middle + size * 0.3, Math.round(size * 0.8), doc.name, theme.ink));
    });
    y += at.row;
  }
  return `<g color="${theme.ink}">${out.join('')}</g>`;
}

/**
 * A review sheet of interface icons: on a light and a dark surface, the family in a row, the same row blurred, then
 * each icon beside its name at the sizes it is used at. Drawn at `density` device pixels per CSS pixel.
 */
export function review(docs: IconDoc[], options: ReviewOptions = {}): { svg: string; width: number; legend: string } {
  const sizes = options.sizes ?? [16, 20, 24];
  const density = options.density ?? 2;
  const at = layout(docs, sizes);
  const panels = THEMES.map((theme, index) => panel(docs, at, theme, index * at.width)).join('');
  const width = 2 * at.width;
  const root = attrs([
    ['xmlns', 'http://www.w3.org/2000/svg'],
    ['viewBox', `0 0 ${num(width)} ${num(at.height)}`],
    ['width', width * density],
    ['height', at.height * density],
    ['font-family', FONT],
  ]);
  const filter = `<defs><filter id="ni-review-squint" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${num((BLUR * (docs[0]?.size ?? 24)) / at.big)}"/></filter></defs>`;
  const legend = `left light, right dark. Top: the family at ${at.big} px, then the same row blurred, then each icon beside its name at ${sizes.join(', ')} px. Drawn at ${density} device pixels per CSS pixel.`;
  return { svg: `<svg${root}>${filter}${panels}</svg>`, width: width * density, legend };
}
