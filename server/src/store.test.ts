import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { newDoc, newDocIn, newPack } from '@netsuicon/core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Store } from './store';

let dir: string;
let store: Store;

beforeEach(() => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'netsuicon-store-'));
  store = new Store(dir);
});

afterEach(() => fs.rmSync(dir, { recursive: true, force: true }));

describe('reading the folder again', () => {
  it('gives back the same document while its file is unchanged', () => {
    store.write(newDoc('bell', 'micro'));
    const [first] = store.all();
    expect(store.all()[0]).toBe(first);
  });

  it('reads a file again once it changed', () => {
    store.write(newDoc('bell', 'micro'));
    store.all();
    store.write({ ...newDoc('bell', 'micro'), size: 32 });
    expect(store.all()[0]!.size).toBe(32);
  });

  it('checks an icon again when its pack changed', () => {
    const pack = newPack('mail', 'micro');
    store.writePack({ ...pack, palette: { brand: '#7c5cff' } });
    store.write({ ...newDocIn(pack, 'send'), defaults: { stroke: '$brand' } }, 'mail');
    expect(store.all('mail')).toHaveLength(1);
    // The pack loses the colour behind the store's back: the icon can no longer be drawn.
    fs.writeFileSync(path.join(dir, 'mail', 'pack.json'), JSON.stringify({ ...pack, palette: {} }));
    expect(store.all('mail')).toHaveLength(0);
  });

  it('forgets a file that was removed', () => {
    store.write(newDoc('bell', 'micro'));
    store.all();
    fs.rmSync(path.join(dir, 'bell.nicon.json'));
    expect(store.all()).toEqual([]);
  });
});
