import { partsOf, union, type Box } from './parts';
import { num } from './svg';
import type { IconDoc } from './types';

export const DRAW_FINDING_CODES = ['padding', 'off_centre', 'small', 'stroke_weight', 'white_cutout', 'fixed_colour', 'family_size'] as const;
export type DrawFindingCode = (typeof DRAW_FINDING_CODES)[number];

/** A way an interface icon may read badly beside text or beside its siblings. Advice: the icon is still valid. */
export interface DrawFinding {
  code: DrawFindingCode;
  where: string;
  got: string;
  want: string;
}

/** The size an interface icon is judged at: the smallest it is usually shown, beside 14 px text. */
export const USE_SIZE = 16;
/** A stroke between these, in pixels at the use size, reads as a line beside text: thinner fades, thicker blots. */
const STROKE_PX: [number, number] = [1, 2];
/** The ink of a sibling may be this much larger or smaller than the middle of the family before it looks out of scale.
 * Signs (a chevron, a cross) are drawn smaller than objects on purpose: measured on the packs of this folder, 0.15
 * flagged one icon in ten, mostly those. */
const FAMILY_SPREAD = 0.25;

const WHITE = /^(#fff|#ffffff|#ffff|#ffffffff|white)$/i;
/** Paints that follow the page or show nothing: they are not a colour of their own. */
const FOLLOWS = /^(none|currentColor|transparent|inherit|url\(.*\))$/i;

/** The box of everything an icon shows at rest, strokes included; undefined when it shows nothing. */
export function inkBox(doc: IconDoc): Box | undefined {
  return union(partsOf(doc).map((part) => part.box));
}

const side = (box: Box): number => Math.max(box.x1 - box.x0, box.y1 - box.y0);

function boxFindings(doc: IconDoc, box: Box): DrawFinding[] {
  const out: DrawFinding[] = [];
  // One unit of a 24 view box: the room an interface icon keeps around its ink.
  const pad = doc.size / 24;
  const over = Math.max(pad - box.x0, pad - box.y0, box.x1 - (doc.size - pad), box.y1 - (doc.size - pad));
  if (over > 0.05 * pad) out.push({ code: 'padding', where: 'icon', got: `x ${num(box.x0)}–${num(box.x1)} · y ${num(box.y0)}–${num(box.y1)}`, want: `${num(pad)}–${num(doc.size - pad)}` });
  const [dx, dy] = [(box.x0 + box.x1 - doc.size) / 2, (box.y0 + box.y1 - doc.size) / 2];
  // A play triangle or an arrow may sit off its box on purpose: only a clear shift is reported.
  if (Math.hypot(dx, dy) > 1.5 * pad) out.push({ code: 'off_centre', where: 'icon', got: `${num(dx)} · ${num(dy)}`, want: `≤ ${num(1.5 * pad)}` });
  if (side(box) < 0.6 * doc.size) out.push({ code: 'small', where: 'icon', got: num(side(box)), want: `≥ ${num(0.6 * doc.size)}` });
  return out;
}

function paintFindings(doc: IconDoc, inPack: boolean): DrawFinding[] {
  const out: DrawFinding[] = [];
  const [thin, thick] = STROKE_PX.map((px) => (px * doc.size) / USE_SIZE) as [number, number];
  for (const part of partsOf(doc)) {
    const where = `node "${part.id}"`;
    if (part.stroke !== undefined && !part.background && (part.stroke < thin * 0.95 || part.stroke > thick * 1.05)) {
      out.push({ code: 'stroke_weight', where, got: `${num(part.stroke)} (${num((part.stroke * USE_SIZE) / doc.size)} px)`, want: `${num(thin)}–${num(thick)}` });
    }
    const white = part.paints.find((paint) => WHITE.test(paint));
    if (white) out.push({ code: 'white_cutout', where, got: white, want: 'fillRule evenodd' });
    // In a pack the palette is the theme; outside one, a fixed colour does not follow the text around it.
    const fixed = part.paints.find((paint) => !FOLLOWS.test(paint) && !WHITE.test(paint));
    if (!inPack && fixed) out.push({ code: 'fixed_colour', where, got: fixed, want: 'currentColor' });
  }
  return out;
}

/**
 * Where an interface icon may read badly at its use size: ink past the padding, off centre, small in its box, a
 * stroke too thin or too heavy at 16 px, a white shape used as a hole (it shows on a dark screen), a fixed colour
 * outside a pack. Measured on the shapes at rest. Only for mode `micro`; give it the icon as drawn, pack style in.
 */
export function drawLint(doc: IconDoc, inPack = false): DrawFinding[] {
  if (doc.mode !== 'micro') return [];
  const box = inkBox(doc);
  if (box === undefined) return [];
  return [...boxFindings(doc, box), ...paintFindings(doc, inPack)];
}

/** The middle value of a list. */
function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid]! : (sorted[mid - 1]! + sorted[mid]!) / 2;
}

/**
 * The icons of a family whose ink is clearly larger or smaller than the middle of the family, by the longer side of
 * its box: beside each other they look out of scale. Needs three icons with ink; keyed by icon name.
 */
export function familyLint(docs: IconDoc[]): Map<string, DrawFinding> {
  const sized = docs.filter((doc) => doc.mode === 'micro').flatMap((doc) => {
    const box = inkBox(doc);
    return box === undefined ? [] : [{ doc, share: side(box) / doc.size }];
  });
  const out = new Map<string, DrawFinding>();
  if (sized.length < 3) return out;
  const middle = median(sized.map((entry) => entry.share));
  for (const { doc, share } of sized) {
    if (Math.abs(share / middle - 1) <= FAMILY_SPREAD) continue;
    const pct = (value: number): string => `${Math.round(value * 100)}%`;
    out.set(doc.name, { code: 'family_size', where: 'icon', got: pct(share), want: `${pct(middle * (1 - FAMILY_SPREAD))}–${pct(middle * (1 + FAMILY_SPREAD))}` });
  }
  return out;
}

const SAID: Record<DrawFindingCode, string> = {
  padding: 'ink past the padding of the view box: it touches the edge, or is cut',
  off_centre: 'ink off centre, across and down (negative: left, up)',
  small: 'ink small in its box: it reads smaller than its neighbours',
  stroke_weight: `stroke outside 1 to 2 px at ${USE_SIZE} px: it fades, or blots, beside text`,
  white_cutout: 'white paint used as a hole: it shows as a white patch on a dark screen; cut it, or leave a gap',
  fixed_colour: 'a fixed colour: the icon will not follow the colour of the text around it',
  family_size: 'ink out of scale with the rest of the pack (longer side of its box)',
};

export function drawFindingText(finding: DrawFinding): string {
  return `${finding.where}: ${SAID[finding.code]} (${finding.got}; aim: ${finding.want})`;
}
