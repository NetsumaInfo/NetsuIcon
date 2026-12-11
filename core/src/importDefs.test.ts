import { describe, expect, it } from 'vitest';
import { applyOps, exportReact, IconError, importSvg, newDoc, toSvg, type IconNode } from './index';

const svg = (body: string): string => `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 100 100">${body}</svg>`;

describe('importSvg, what shapes point at', () => {
  it('draws a <use> as a group: its paint reaches the element, which keeps its own, and x and y move it last', () => {
    const { doc, dropped } = importSvg(
      svg('<defs><path id="Leaf" d="M0 0h10v10z" stroke="#000"/></defs><use xlink:href="#Leaf" fill="#f00" stroke-width="4" x="5" y="6" transform="rotate(10 50 50)"/>'),
      { name: 'x' },
    );
    expect(dropped).toEqual([]);
    // Two moves: one group each, the transform outermost; the group of the <use> carries its paint.
    const inside = (node: IconNode): IconNode => (node as { children: IconNode[] }).children[0]!;
    const [outer] = doc.nodes as [IconNode];
    expect(outer).toMatchObject({ type: 'group', rotate: 10, origin: [50, 50] });
    expect(inside(outer)).toMatchObject({ type: 'group', translate: [5, 6] });
    expect(inside(inside(outer))).toMatchObject({ type: 'group', fill: '#f00', strokeWidth: 4 });
    expect(inside(inside(inside(outer)))).toMatchObject({ type: 'path', id: 'leaf', stroke: '#000' });
  });

  it('draws the content of a symbol, and leaves out a <use> of nothing or of itself', () => {
    const { doc, dropped } = importSvg(
      svg('<symbol id="m" viewBox="0 0 10 10"><circle cx="5" cy="5" r="5"/></symbol><use href="#m" width="10" height="10"/><use href="#gone"/><g id="loop"><use href="#loop"/></g>'),
      { name: 'x' },
    );
    expect((doc.nodes[0] as { children: IconNode[] }).children.map((node) => node.type)).toEqual(['circle']);
    expect(dropped).toEqual(['<use href="#gone"> points at nothing that can be drawn: left out', '<use href="#loop"> points at nothing that can be drawn: left out']);
  });

  it('reads a plain blur, a one-path clip, a gradient and the paint order; a colour is not a link', () => {
    const { doc, dropped } = importSvg(
      svg(
        '<defs><filter id="soft"><feGaussianBlur stdDeviation="3"/></filter><clipPath id="top"><path d="M0 0H100V50H0Z"/></clipPath>' +
          '<linearGradient id="Sky"><stop offset="0" stop-color="#fff"/><stop offset="100%" style="stop-color:#00f"/></linearGradient></defs>' +
          '<g clip-path="url(#top)" paint-order="stroke"><circle cx="50" cy="50" r="40" fill="url(#Sky)" stroke="#123456" filter="url(#soft)"/></g>',
      ),
      { name: 'x' },
    );
    expect(dropped).toEqual([]);
    expect(doc.nodes[0]).toMatchObject({ clip: 'M0 0H100V50H0Z', paintOrder: 'stroke' });
    expect((doc.nodes[0] as { children: IconNode[] }).children[0]).toMatchObject({ fill: 'url(#sky)', stroke: '#123456', blur: 3 });
    // SVG runs a linear gradient left to right by default; the document is told so.
    expect(doc.gradients).toEqual([{ id: 'sky', type: 'linear', from: [0, 0], to: [1, 0], stops: [{ offset: 0, color: '#fff' }, { offset: 1, color: '#00f' }] }]);
  });

  it('names the filters, clips and gradients it cannot read, and draws without them', () => {
    const { doc, dropped } = importSvg(
      svg(
        '<defs><filter id="f"><feOffset dx="2"/><feGaussianBlur stdDeviation="2"/></filter><clipPath id="c"><circle r="5"/></clipPath>' +
          '<linearGradient id="u" gradientUnits="userSpaceOnUse"><stop offset="0"/></linearGradient></defs>' +
          '<rect width="10" height="10" filter="url(#f)" clip-path="url(#c)" fill="url(#u)"/>',
      ),
      { name: 'x' },
    );
    expect(doc.nodes[0]).not.toHaveProperty('blur');
    expect(doc.nodes[0]).not.toHaveProperty('fill');
    expect(dropped).toHaveLength(3);
  });
});

describe('blur, clip and paint order in the outputs', () => {
  const doc = applyOps(newDoc('glow', 'app', 100), [
    { op: 'add_node', node: { type: 'circle', id: 'halo', cx: 50, cy: 50, r: 30, fill: '#0ff', blur: 6, clip: 'M0 0H100V50H0Z', paintOrder: 'stroke' } },
  ]);

  it('writes a filter and a clip path per node, under the prefix of the icon', () => {
    const out = toSvg(doc);
    expect(out).toContain('<filter id="ni-glow-blur-halo" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>');
    expect(out).toContain('<clipPath id="ni-glow-clip-halo"><path d="M0 0H100V50H0Z"/></clipPath>');
    expect(out).toContain('paint-order="stroke" filter="url(#ni-glow-blur-halo)" clip-path="url(#ni-glow-clip-halo)"');
  });

  it('carries them into the React component', () => {
    const out = exportReact(doc);
    expect(out).toContain('<defs dangerouslySetInnerHTML={{ __html: "<filter id=\\"ni-glow-blur-halo\\"');
    expect(out).toContain('clipPath="url(#ni-glow-clip-halo)"');
    expect(out).toContain('paintOrder="stroke"');
  });

  it('refuses a negative blur, an empty clip and an unknown paint order', () => {
    const add = (node: Record<string, unknown>) => () => applyOps(newDoc('x', 'app', 100), [{ op: 'add_node', node: { type: 'circle', id: 'c', cx: 1, cy: 1, r: 1, ...node } as IconNode }]);
    for (const wrong of [{ blur: -1 }, { clip: ' ' }, { paintOrder: 'fill' }]) expect(add(wrong)).toThrow(IconError);
  });
});
