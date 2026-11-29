import http from 'node:http';
import type { AddressInfo } from 'node:net';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import type { CallToolResult } from '@modelcontextprotocol/sdk/types.js';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { z } from 'zod';
import { codeEndpoint } from './codeMode';

const PICTURE = { type: 'image' as const, data: 'QUJD', mimeType: 'image/png' };
const GUIDE = `Follow this. ${'x'.repeat(9000)} END`;

let edited: string[];
let running: http.Server;
let url: URL;
const clients: Client[] = [];

function build(): McpServer {
  const server = new McpServer({ name: 'fake', version: '0' });
  const says = (text: string): CallToolResult => ({ content: [{ type: 'text', text }] });
  server.registerTool('list', { description: 'Lists.' }, () => says(JSON.stringify([{ id: 'a' }, { id: 'b' }])));
  server.registerTool('words', { description: 'Answers in words.' }, () => says('two things'));
  server.registerTool('look', { description: 'Shows.' }, () => ({ content: [PICTURE] }));
  server.registerTool('refuse', { description: 'Refuses.' }, () => ({ ...says('not_found: no such thing'), isError: true }));
  server.registerTool('edit', { description: 'Edits.', inputSchema: { id: z.string().describe('Its id.'), size: z.number().max(10).optional() } }, async ({ id }) => {
    edited.push(id);
    await new Promise((done) => setTimeout(done, 20));
    return says('done');
  });
  return server;
}

/** A server as `main.ts` runs it. Calling it again on the same port is a restart. */
async function listen(port = 0): Promise<void> {
  const endpoint = codeEndpoint({ label: 'Fake', guide: GUIDE, build });
  running = http.createServer(async (req, res) => {
    if (req.method !== 'POST') return void res.writeHead(405).end();
    const chunks: Buffer[] = [];
    for await (const chunk of req) chunks.push(chunk as Buffer);
    await endpoint(req, res, JSON.parse(Buffer.concat(chunks).toString('utf8')));
  });
  await new Promise<void>((done) => running.listen(port, '127.0.0.1', done));
  url = new URL(`http://127.0.0.1:${(running.address() as AddressInfo).port}/mcp-code`);
}

async function stop(): Promise<void> {
  running.closeAllConnections();
  await new Promise((done) => running.close(done));
  // Lets the client see its idle connections closed, as it does while a real server restarts.
  await new Promise((done) => setTimeout(done, 100));
}

async function connect(): Promise<Client> {
  const client = new Client({ name: 'test', version: '0' });
  await client.connect(new StreamableHTTPClientTransport(url));
  clients.push(client);
  return client;
}

async function run(client: Client, code: string): Promise<{ out: Record<string, unknown>; content: CallToolResult['content'] }> {
  const { content } = (await client.callTool({ name: 'netsu_code', arguments: { code } })) as CallToolResult;
  return { out: JSON.parse((content[0] as { text: string }).text) as Record<string, unknown>, content };
}

async function api(client: Client, names: string[]): Promise<string[]> {
  const { content } = (await client.callTool({ name: 'netsu_api', arguments: { names } })) as CallToolResult;
  return content.map((part) => (part as { text: string }).text);
}

beforeEach(async () => {
  edited = [];
  await listen();
});

afterEach(async () => {
  await Promise.all(clients.splice(0).map((client) => client.close()));
  await stop();
});

describe('code mode', () => {
  it('lists two tools, short enough for clients not to cut them', async () => {
    const client = await connect();
    const { tools } = await client.listTools();
    expect(tools.map((tool) => tool.name)).toEqual(['netsu_code', 'netsu_api']);
    expect(tools[0]?.description).toMatch(/drives Fake\.[\s\S]*\bedit\b/);
    expect(Math.max(...tools.map((tool) => tool.description?.length ?? 0), client.getInstructions()?.length ?? 0)).toBeLessThan(4000);
  });

  it('runs a script that reads, edits, and returns only its answer', async () => {
    const { out } = await run(
      await connect(),
      `const { value } = await nr.list();
       for (const { id } of value) await nr.edit({ id });
       let refused = ''; try { await nr.refuse(); } catch (e) { refused = e.message; }
       return [value.length, (await nr.words()).text, refused];`,
    );
    expect(out.result).toEqual([2, 'two things', 'refuse: not_found: no such thing']);
    expect(edited).toEqual(['a', 'b']);
  });

  it('refuses wrong arguments, before the tool or by its own checks', async () => {
    const client = await connect();
    expect((await run(client, 'await nr.edit({ name: "a" });')).out.error).toMatch(/unknown parameter "name"[\s\S]*id \(required\): string/);
    expect((await run(client, 'await nr.edit({ id: "a", size: 99 });')).out.ok).toBe(false);
    expect(edited).toEqual([]);
  });

  it('attaches a picture only when the script shows it', async () => {
    const client = await connect();
    expect((await run(client, 'await nr.look(); return 1;')).content).toHaveLength(1);
    expect((await run(client, 'nr.show(await nr.look()); return 1;')).content[1]).toEqual(PICTURE);
  });

  it('gives scripts nothing of the machine', async () => {
    const { out } = await run(await connect(), 'return [typeof process, typeof require, typeof fetch];');
    expect(out.result).toEqual(['undefined', 'undefined', 'undefined']);
  });

  it('gives the whole guide once, and again when asked', async () => {
    const client = await connect();
    const first = await api(client, ['edit']);
    expect(first[0]).toMatch(/END$/);
    expect(first[1]).toContain('Its id.');
    expect(await api(client, ['edit'])).toHaveLength(1);
    expect(await api(client, ['guide!'])).toEqual([first[0]]);
  });

  it('keeps what the scripts of an agent store, apart from those of another', async () => {
    const [one, two] = [await connect(), await connect()];
    await run(one, 'store.n = 1;');
    expect((await run(two, 'return store.n ?? "nothing";')).out.result).toBe('nothing');
    expect((await run(one, 'return store.n;')).out.result).toBe(1);
  });

  it('goes on with the same agent after a restart, with nothing kept', async () => {
    const client = await connect();
    await run(client, 'store.n = 1;');
    const port = Number(url.port);
    await stop();
    await listen(port);
    expect((await run(client, 'return store.n ?? "nothing";')).out.result).toBe('nothing');
    expect((await api(client, ['edit']))[0]).toMatch(/END$/);
  });

  it('stops a script its agent cancelled or left', async () => {
    const loop = { name: 'netsu_code', arguments: { code: 'for (;;) await nr.edit({ id: "x" });' } };
    const still = async (): Promise<boolean> => {
      await new Promise((done) => setTimeout(done, 300));
      const before = edited.length;
      await new Promise((done) => setTimeout(done, 300));
      return edited.length > before;
    };
    const client = await connect();
    const cancel = new AbortController();
    const cancelled = client.callTool(loop, undefined, { signal: cancel.signal }).catch(() => undefined);
    expect(await still()).toBe(true);
    cancel.abort();
    await cancelled;
    expect(await still()).toBe(false);

    const gone = new AbortController();
    const headers = { 'content-type': 'application/json', accept: 'application/json, text/event-stream' };
    const left = fetch(url, { method: 'POST', headers, signal: gone.signal, body: JSON.stringify({ jsonrpc: '2.0', id: 7, method: 'tools/call', params: loop }) }).catch(() => undefined);
    expect(await still()).toBe(true);
    gone.abort();
    await left;
    expect(await still()).toBe(false);
  }, 15_000);
});
