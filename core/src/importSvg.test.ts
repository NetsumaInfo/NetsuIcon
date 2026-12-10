import { describe, expect, it } from 'vitest';
import { IconError, importSvg, inkBox, toSvg } from './index';

// Drawn here in the style of the common open icon sets: a 24 view box, stroked in currentColor.
const BELL = `<?xml version="1.0"?>
<!-- a bell -->
<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor"
  stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="icon icon-bell">
  <title>Bell</title>
  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/>
  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>
</svg>`;

function codeOf(run: () => unknown): string {
  try {
    run();
  } catch (error) {
    if (error instanceof IconError) return error.code;
    throw error;
  }
  return 'no error';
}

describe('importSvg', () => {
  it('reads shapes and the root style, and leaves out the title', () => {
    const { doc, dropped } = importSvg(BELL, { name: 'bell' });
    expect(doc).toMatchObject({ mode: 'micro', size: 24, defaults: { fill: 'none', stroke: 'currentColor', strokeWidth: 2, linecap: 'round' } });
    expect(doc.nodes.map((node) => [node.type, node.id])).toEqual([['path', 'path'], ['path', 'path-2']]);
    expect(dropped).toEqual([]);
  });

  it('leaves out what the pack already gives, and names its colours', () => {
    const svg = '<svg viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><circle id="Sun Core" cx="12" cy="12" r="4" fill="#F5A524"/></svg>';
    const { doc } = importSvg(svg, { name: 'sun', style: { stroke: 'currentColor' }, palette: { sun: '#f5a524' } });
    expect(doc.defaults).toEqual({ strokeWidth: 2 });
    expect(doc.nodes[0]).toMatchObject({ type: 'circle', id: 'sun-core', fill: '$sun' });
  });

  it('turns polylines, polygons and style declarations into what an icon holds', () => {
    const svg = '<svg viewBox="0 0 24 24"><polyline points="4 12, 10 18 20 6" style="stroke: red; fill:none"/><polygon points="2,2 6,2 4,5"/></svg>';
    const { doc } = importSvg(svg, { name: 'check' });
    expect(doc.nodes[0]).toMatchObject({ type: 'path', d: 'M4 12 L10 18 L20 6', stroke: 'red', fill: 'none' });
    expect(doc.nodes[1]).toMatchObject({ type: 'path', d: 'M2 2 L6 2 L4 5 Z' });
  });

  it('fits another view box into the size asked, centred', () => {
    const svg = '<svg viewBox="0 0 16 8"><rect x="0" y="0" width="16" height="8"/></svg>';
    const { doc } = importSvg(svg, { name: 'bar', size: 24 });
    const box = inkBox(doc)!;
    expect([box.x0, box.y0, box.x1, box.y1].map((v) => Math.round(v * 100) / 100)).toEqual([0, 6, 24, 18]);
  });

  it('keeps simple transforms, one group per step when there are several', () => {
    const one = importSvg('<svg viewBox="0 0 24 24"><rect width="4" height="4" transform="rotate(45 12 12)"/></svg>', { name: 'a' }).doc;
    expect(one.nodes[0]).toMatchObject({ type: 'rect', rotate: 45, origin: [12, 12] });
    const two = importSvg('<svg viewBox="0 0 24 24"><rect width="4" height="4" transform="translate(2 3) scale(2)"/></svg>', { name: 'b' }).doc;
    expect(two.nodes[0]).toMatchObject({ type: 'group', translate: [2, 3], children: [{ type: 'group', scale: 2, children: [{ type: 'rect' }] }] });
    expect(toSvg(two)).toContain('translate(2 3)');
  });

  it('lists what it leaves out', () => {
    const svg = '<svg viewBox="0 0 24 24"><defs><linearGradient id="g"/></defs><text>Hi</text><circle cx="12" cy="12" r="9" fill-opacity="0.5"/></svg>';
    const { doc, dropped } = importSvg(svg, { name: 'x' });
    expect(doc.nodes).toHaveLength(1);
    expect(dropped).toEqual(['<defs> is not an icon shape: left out', '<text> is not an icon shape: left out', '<circle id="circle">: fill-opacity is not read']);
  });

  it('refuses a document type, a skew, a broken file and an empty one', () => {
    expect(codeOf(() => importSvg('<!DOCTYPE svg [<!ENTITY a "b">]><svg viewBox="0 0 24 24"><circle r="1"/></svg>', { name: 'x' }))).toBe('bad_svg');
    expect(codeOf(() => importSvg('<svg viewBox="0 0 24 24"><rect width="2" height="2" transform="skewX(10)"/></svg>', { name: 'x' }))).toBe('bad_svg');
    expect(codeOf(() => importSvg('<svg viewBox="0 0 24 24"><g><circle r="1"/></svg>', { name: 'x' }))).toBe('bad_svg');
    expect(codeOf(() => importSvg('<svg viewBox="0 0 24 24"><title>t</title></svg>', { name: 'x' }))).toBe('bad_svg');
  });
});
