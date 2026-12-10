import { describe, expect, it } from 'vitest';
import { applyOps, newDoc, review } from './index';

const ring = (name: string) => applyOps(newDoc(name, 'micro'), [{ op: 'add_node', node: { type: 'circle', id: 'ring', cx: 12, cy: 12, r: 9 } }]);

describe('review', () => {
  it('draws each icon on both surfaces: twice in the family rows, once per size beside its name', () => {
    const { svg, width, legend } = review([ring('bell'), ring('send')], { sizes: [16, 24] });
    expect(svg.match(/<circle /g)).toHaveLength(2 * 2 * (2 + 2));
    expect(svg.match(/>bell<\/text>/g)).toHaveLength(2 * 2);
    expect(svg).toContain('fill="#15171c"');
    expect(svg).toContain('url(#ni-review-squint)');
    expect(legend).toContain('16, 24 px');
    expect(svg).toContain(`width="${width}"`);
  });

  it('escapes a name in the text it writes', () => {
    const doc = { ...ring('a'), name: 'a<b' };
    expect(review([doc]).svg).toContain('a&lt;b');
  });
});
