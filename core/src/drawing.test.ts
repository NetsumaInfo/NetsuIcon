import { describe, expect, it } from 'vitest';
import { applyOps, drawLint, familyLint, inkBox, newDoc, type IconDoc, type IconNode } from './index';

function icon(name: string, nodes: IconNode[], mode: 'micro' | 'app' = 'micro'): IconDoc {
  return applyOps(newDoc(name, mode), nodes.map((node) => ({ op: 'add_node' as const, node })));
}

const codes = (doc: IconDoc, inPack = false): string[] => drawLint(doc, inPack).map((finding) => finding.code);

describe('drawLint', () => {
  it('finds nothing wrong with a centred, padded circle drawn in currentColor', () => {
    expect(codes(icon('ring', [{ type: 'circle', id: 'ring', cx: 12, cy: 12, r: 9 }]))).toEqual([]);
  });

  it('measures the ink with half the stroke around the outline', () => {
    expect(inkBox(icon('ring', [{ type: 'circle', id: 'ring', cx: 12, cy: 12, r: 9 }]))).toMatchObject({ x0: 2, y0: 2, x1: 22, y1: 22 });
  });

  it('reports ink past the padding, off centre and small', () => {
    expect(codes(icon('edge', [{ type: 'line', id: 'bar', x1: 0, y1: 12, x2: 24, y2: 12 }]))).toContain('padding');
    expect(codes(icon('low', [{ type: 'rect', id: 'box', x: 10, y: 12, width: 12, height: 10 }]))).toContain('off_centre');
    expect(codes(icon('dot', [{ type: 'circle', id: 'dot', cx: 12, cy: 12, r: 4 }]))).toContain('small');
  });

  it('weighs a stroke at 16 px: 2 units of 24 pass, 1 and 3.5 do not', () => {
    const ring = (strokeWidth: number) => icon('ring', [{ type: 'circle', id: 'ring', cx: 12, cy: 12, r: 9, strokeWidth }]);
    expect(codes(ring(2))).not.toContain('stroke_weight');
    expect(codes(ring(1))).toContain('stroke_weight');
    expect(codes(ring(3.5))).toContain('stroke_weight');
  });

  it('reports a white hole, and a fixed colour only outside a pack', () => {
    const doc = icon('badge', [
      { type: 'circle', id: 'disc', cx: 12, cy: 12, r: 9, fill: '#1b2a41' },
      { type: 'circle', id: 'hole', cx: 12, cy: 12, r: 3, fill: '#FFFFFF', stroke: 'none' },
    ]);
    expect(codes(doc)).toEqual(expect.arrayContaining(['white_cutout', 'fixed_colour']));
    expect(codes(doc, true)).not.toContain('fixed_colour');
  });

  it('leaves props and application icons alone', () => {
    const prop = icon('ring', [
      { type: 'circle', id: 'ring', cx: 12, cy: 12, r: 9 },
      { type: 'line', id: 'sheet', x1: 0, y1: 0, x2: 24, y2: 24, opacity: 0 },
    ]);
    expect(codes(prop)).toEqual([]);
    expect(codes(icon('app', [{ type: 'circle', id: 'dot', cx: 512, cy: 512, r: 40, fill: '#fff' }], 'app'))).toEqual([]);
  });
});

describe('familyLint', () => {
  const ring = (name: string, r: number) => icon(name, [{ type: 'circle', id: 'ring', cx: 12, cy: 12, r }]);

  it('names the icon whose ink is out of scale with the others', () => {
    const found = familyLint([ring('a', 9), ring('b', 9), ring('c', 8.5), ring('d', 6)]);
    expect([...found.keys()]).toEqual(['d']);
    expect(found.get('d')).toMatchObject({ code: 'family_size' });
  });

  it('needs three icons to have a middle', () => {
    expect(familyLint([ring('a', 9), ring('b', 4)]).size).toBe(0);
  });
});
