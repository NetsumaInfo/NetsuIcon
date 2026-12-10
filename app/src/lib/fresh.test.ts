import { newDoc } from '@netsuicon/core';
import { describe, expect, it } from 'vitest';
import { changedIcons, iconKey, prints } from './fresh';

const bell = newDoc('bell', 'micro');
const send = newDoc('send', 'micro');

describe('the icons the agent just changed', () => {
  it('marks nothing at the first reading', () => {
    expect(changedIcons(undefined, prints([bell], []))).toEqual([]);
  });

  it('marks an icon whose file changed, and a new one, by pack and name', () => {
    const before = prints([bell], [{ pack: { name: 'mail' }, icons: [send] }]);
    const after = prints([{ ...bell, size: 32 }], [{ pack: { name: 'mail' }, icons: [send, newDoc('trash', 'micro')] }]);
    expect(changedIcons(before, after).sort()).toEqual([iconKey(undefined, 'bell'), iconKey('mail', 'trash')].sort());
  });

  it('tells apart two icons of the same name in two places', () => {
    const before = prints([bell], [{ pack: { name: 'mail' }, icons: [bell] }]);
    const after = prints([bell], [{ pack: { name: 'mail' }, icons: [{ ...bell, size: 32 }] }]);
    expect(changedIcons(before, after)).toEqual(['mail/bell']);
  });

  it('marks nothing when nothing changed or an icon went away', () => {
    const before = prints([bell, send], []);
    expect(changedIcons(before, prints([bell], []))).toEqual([]);
  });
});
