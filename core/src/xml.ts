import { IconError } from './types';

/** An element of a small XML document: its tag, its attributes, its children. Text is left out. */
export interface XmlElement {
  tag: string;
  attrs: Record<string, string>;
  children: XmlElement[];
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" };

function decode(value: string): string {
  return value.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (whole, name: string) => {
    if (name[0] === '#') return String.fromCodePoint(name[1] === 'x' || name[1] === 'X' ? parseInt(name.slice(2), 16) : parseInt(name.slice(1), 10));
    return ENTITIES[name] ?? whole;
  });
}

const ATTR = /([^\s=/>]+)\s*=\s*("([^"]*)"|'([^']*)')/g;

function attributes(source: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const match of source.matchAll(ATTR)) out[match[1]!] = decode(match[3] ?? match[4] ?? '');
  return out;
}

function bad(message: string): never {
  throw new IconError('bad_svg', message);
}

/**
 * Reads the elements of an SVG file: enough for icons, not a whole XML parser. Comments, the prolog, CDATA and
 * text are skipped. A document type is refused: its entities could stand for anything.
 */
export function parseXml(source: string): XmlElement {
  const root: XmlElement = { tag: '#root', attrs: {}, children: [] };
  const open: XmlElement[] = [root];
  const token = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<\?[\s\S]*?\?>|<!DOCTYPE|<\/\s*([^\s>]+)\s*>|<([^\s/>!?]+)((?:\s+[^\s=/>]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*(\/?)>/gi;
  for (const match of source.matchAll(token)) {
    const [whole, closing, tag, attrSource, selfClosing] = match;
    if (whole.toUpperCase() === '<!DOCTYPE') bad('The SVG declares a document type: it is refused, its entities could stand for anything.');
    if (closing !== undefined) {
      const top = open.pop();
      if (top === undefined || top === root || top.tag !== closing) bad(`The SVG closes <${closing}> where it is not open.`);
      continue;
    }
    if (tag === undefined) continue;
    const element: XmlElement = { tag, attrs: attributes(attrSource ?? ''), children: [] };
    open[open.length - 1]!.children.push(element);
    if (selfClosing !== '/') open.push(element);
  }
  if (open.length > 1) bad(`The SVG leaves <${open[open.length - 1]!.tag}> open.`);
  const svg = root.children.find((element) => element.tag === 'svg');
  if (svg === undefined) bad('No <svg> element found.');
  return svg;
}
