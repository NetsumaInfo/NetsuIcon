import type { Gradient, GradientStop, Pair } from './types';
import type { XmlElement } from './xml';

/** Every element of the document that has an id: what `url(#…)` and `<use>` point at. */
export function byId(root: XmlElement, out = new Map<string, XmlElement>()): Map<string, XmlElement> {
  for (const child of root.children) {
    if (child.attrs.id !== undefined && !out.has(child.attrs.id)) out.set(child.attrs.id, child);
    byId(child, out);
  }
  return out;
}

/** The id inside `url(#id)`: a paint, a filter or a clip that points at another element. */
export function refOf(value: string | undefined): string | undefined {
  return value?.trim().match(/^url\(\s*['"]?#([^'")\s]+)['"]?\s*\)$/)?.[1];
}

/** The id an `href` points at, `#id`: also the older `xlink:href`. */
export function hrefOf(element: XmlElement): string | undefined {
  return (element.attrs.href ?? element.attrs['xlink:href'])?.trim().match(/^#(.+)$/)?.[1];
}

function fraction(value: string | undefined, fallback: number): number | undefined {
  if (value === undefined) return fallback;
  const parsed = parseFloat(value);
  if (!Number.isFinite(parsed)) return undefined;
  return value.trim().endsWith('%') ? parsed / 100 : parsed;
}

function stopOf(stop: XmlElement): GradientStop | undefined {
  const attrs: Record<string, string> = { ...stop.attrs };
  for (const part of (stop.attrs.style ?? '').split(';')) {
    const [key, ...rest] = part.split(':');
    if (key?.trim() && rest.length > 0) attrs[key.trim()] = rest.join(':').trim();
  }
  const offset = fraction(attrs.offset, 0);
  const opacity = attrs['stop-opacity'] === undefined ? undefined : parseFloat(attrs['stop-opacity']);
  if (offset === undefined || (opacity !== undefined && !Number.isFinite(opacity))) return undefined;
  return { offset: Math.min(1, Math.max(0, offset)), color: attrs['stop-color'] ?? '#000000', ...(opacity === undefined ? {} : { opacity }) };
}

/**
 * A gradient of the SVG as the document holds one: coordinates that are fractions of the shape's box. One drawn in
 * the units of the page, turned by a transform or borrowing another's stops cannot be: undefined.
 */
export function gradientOf(element: XmlElement, id: string): Gradient | undefined {
  const a = element.attrs;
  if (a.gradientUnits === 'userSpaceOnUse' || a.gradientTransform !== undefined || hrefOf(element) !== undefined) return undefined;
  const stops = element.children.filter((child) => child.tag === 'stop').map(stopOf);
  if (stops.length === 0 || stops.some((stop) => stop === undefined)) return undefined;
  const at = (x: string, y: string, fx: number, fy: number): Pair | undefined => {
    const pair = [fraction(a[x], fx), fraction(a[y], fy)];
    return pair.every((n) => n !== undefined) ? (pair as Pair) : undefined;
  };
  if (element.tag === 'radialGradient') {
    const center = at('cx', 'cy', 0.5, 0.5);
    const radius = fraction(a.r, 0.5);
    if (!center || radius === undefined) return undefined;
    return { id, type: 'radial', center, radius, stops: stops as GradientStop[] };
  }
  // SVG runs a linear gradient from left to right unless told otherwise: written out, since the document's default is downward.
  const [from, to] = [at('x1', 'y1', 0, 0), at('x2', 'y2', 1, 0)];
  if (!from || !to) return undefined;
  return { id, type: 'linear', from, to, stops: stops as GradientStop[] };
}

/** The radius of a filter that is one Gaussian blur, the same on both axes. Any other filter: undefined. */
export function blurOf(filter: XmlElement): number | undefined {
  const [only, ...more] = filter.children;
  if (!only || more.length > 0 || only.tag !== 'feGaussianBlur' || only.attrs.in !== undefined) return undefined;
  const radius = (only.attrs.stdDeviation ?? '').trim().split(/[\s,]+/).map(Number);
  if (radius.length > 2 || !Number.isFinite(radius[0]) || (radius.length === 2 && radius[1] !== radius[0])) return undefined;
  return radius[0]! >= 0 ? radius[0] : undefined;
}

/** The path data of a clip path that is one plain path in the units of the shape it clips. Any other: undefined. */
export function clipOf(clip: XmlElement): string | undefined {
  const [only, ...more] = clip.children;
  if (!only || more.length > 0 || only.tag !== 'path' || only.attrs.transform !== undefined) return undefined;
  if (clip.attrs.clipPathUnits === 'objectBoundingBox' || clip.attrs.transform !== undefined) return undefined;
  return only.attrs.d?.trim() || undefined;
}
