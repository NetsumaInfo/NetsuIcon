import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { Library } from './library';
import { Store } from './store';
import { buildServer } from './tools';

interface Result {
  isError?: boolean;
  content: { type: string; text?: string; data?: string; mimeType?: string }[];
}

let dir: string;
let client: Client;

async function call(name: string, args: Record<string, unknown> = {}): Promise<Result> {
  return (await client.callTool({ name, arguments: args })) as Result;
}

const said = (result: Result): string => result.content.filter((part) => part.type === 'text').map((part) => part.text).join('\n');

const RING = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="9"/></svg>';

beforeEach(async () => {
  dir = fs.mkdtempSync(path.join(os.tmpdir(), 'netsuicon-'));
  const [near, far] = InMemoryTransport.createLinkedPair();
  await buildServer(new Store(dir), new Library(path.join(dir, 'no-library'))).connect(far);
  client = new Client({ name: 'test', version: '0' });
  await client.connect(near);
});

afterEach(async () => {
  await client.close();
  fs.rmSync(dir, { recursive: true, force: true });
});

describe('the drawing tools', () => {
  it('imports an SVG into a pack, fitted to its frame and leaving its style to it', async () => {
    await call('create_pack', { name: 'ui', mode: 'micro', palette: { accent: '#f5a524' } });
    const small = '<svg viewBox="0 0 16 16" stroke="currentColor"><rect x="2" y="2" width="12" height="12" fill="#F5A524"/><text>x</text></svg>';
    const result = await call('import_svg', { name: 'box', pack: 'ui', svg: small });
    expect(result.isError).toBeUndefined();
    expect(said(result)).toContain('<text> is not an icon shape: left out');
    const doc = JSON.parse(fs.readFileSync(path.join(dir, 'ui', 'box.nicon.json'), 'utf8'));
    expect(doc).toMatchObject({ mode: 'micro', size: 24, nodes: [{ type: 'group', scale: 1.5, children: [{ type: 'rect', fill: '$accent' }] }] });
    expect(doc.defaults).toBeUndefined();
    expect(said(await call('import_svg', { name: 'box', pack: 'ui', svg: small }))).toContain('icon_exists');
  });

  it('answers an edit of an interface icon with its drawing checks', async () => {
    await call('import_svg', { name: 'ring', svg: RING });
    const edited = await call('edit_icon', { name: 'ring', ops: [{ op: 'update_node', id: 'circle', set: { r: 3 } }] });
    expect(said(edited)).toContain('ink small in its box');
  });

  it('reviews icons on light and dark at their sizes, and names the one out of scale', async () => {
    await call('create_pack', { name: 'ui', mode: 'micro' });
    for (const [name, r] of [['a', 9], ['b', 9], ['c', 9], ['d', 5]] as const) {
      await call('import_svg', { name, pack: 'ui', svg: RING.replace('r="9"', `r="${r}"`) });
    }
    const result = await call('review', { pack: 'ui' });
    expect(result.content[0]).toMatchObject({ type: 'image', mimeType: 'image/png' });
    expect(said(result)).toContain('left light, right dark');
    expect(said(result)).toContain('out of scale with the family');
    expect(said(result)).toContain('d 50%');
    expect(said(await call('look_pack', { pack: 'ui' }))).toContain('out of scale with the family');
  }, 30_000); // `review` loads the system fonts for the names: seconds on a busy machine.

  it('refuses an application icon and an empty review', async () => {
    await call('create_icon', { name: 'logo', mode: 'app' });
    expect(said(await call('review', { icons: ['logo'] }))).toContain('not_micro');
    expect(said(await call('review', {}))).toContain('nothing_to_review');
  });
});
