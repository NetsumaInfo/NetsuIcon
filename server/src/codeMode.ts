import { randomUUID } from 'node:crypto';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { createRequire } from 'node:module';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/streamableHttp.js';
import { CallToolRequestSchema, ListToolsRequestSchema, type CallToolResult, type Tool } from '@modelcontextprotocol/sdk/types.js';

/** The part of `server/code` used here. It is CommonJS without types: its worker thread runs it as it is. */
interface CodeMode {
  instructions: string;
  listTools(): Promise<Tool[]>;
  callTool(name: string, args: Record<string, unknown>, requestId?: unknown): Promise<CallToolResult>;
  cancelRequest(requestId: unknown): void;
}
interface CodeModeOptions {
  app: string;
  guide(): string;
  listTools(): Promise<Tool[]>;
  callTool(name: string, args: Record<string, unknown>): Promise<unknown>;
}
const load = createRequire(import.meta.url);
const { createCodeMode } = load('../code/index.js') as { createCodeMode(options: CodeModeOptions): CodeMode };
const { fromCallResult } = load('../code/format.js') as { fromCallResult(result: unknown): unknown };

/** The app whose tools the scripts call. */
export interface CodeApp {
  label: string;
  guide: string;
  build(): McpServer;
}

/** What one agent keeps between its scripts. */
interface Session {
  mode: CodeMode;
  close(): void;
}

const MAX_SESSIONS = 20;
const CALL_TIMEOUT_MS = 10 * 60_000;

/** Scripts call the same MCP server as `/mcp`, through a client in memory: the tools check their arguments as usual. */
function openSession(app: CodeApp): Session {
  const client = new Client({ name: 'code-mode', version: '1.0.0' });
  const [near, far] = InMemoryTransport.createLinkedPair();
  const ready = Promise.all([app.build().connect(far), client.connect(near)]);
  const mode = createCodeMode({
    app: app.label,
    guide: () => app.guide,
    listTools: async () => {
      await ready;
      return (await client.listTools()).tools;
    },
    callTool: async (name, args) => {
      await ready;
      return fromCallResult(await client.callTool({ name, arguments: args }, undefined, { timeout: CALL_TIMEOUT_MS }));
    },
  });
  return { mode, close: () => void client.close() };
}

function agentServer(app: CodeApp, { mode }: Session): Server {
  const server = new Server({ name: `${app.label} (code)`, version: '1.0.0' }, { capabilities: { tools: {} }, instructions: mode.instructions });
  server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: await mode.listTools() }));
  server.setRequestHandler(CallToolRequestSchema, async ({ params }, { requestId, signal }) => {
    // The agent went away: its script must not go on changing things unseen.
    signal.addEventListener('abort', () => mode.cancelRequest(requestId));
    return mode.callTool(params.name, params.arguments ?? {}, requestId);
  });
  return server;
}

/**
 * The MCP endpoint of code mode: two tools, one that runs scripts calling the app's tools.
 *
 * Like `/mcp`, each request gets its own server and transport. The session id only finds what the
 * agent's scripts keep: after a restart the same id still works, with nothing kept.
 */
export function codeEndpoint(app: CodeApp): (req: IncomingMessage, res: ServerResponse, body: unknown) => Promise<void> {
  const sessions = new Map<string, Session>();
  const take = (id: string): Session => {
    const session = sessions.get(id) ?? openSession(app);
    // Put back last: the first of the map is the one left alone for longest.
    sessions.delete(id);
    sessions.set(id, session);
    const [oldest] = sessions.keys();
    if (sessions.size > MAX_SESSIONS && oldest !== undefined) {
      sessions.get(oldest)?.close();
      sessions.delete(oldest);
    }
    return session;
  };

  return async (req, res, body) => {
    const { method, params } = (body ?? {}) as { method?: string; params?: { requestId?: unknown } };
    const given = req.headers['mcp-session-id'];
    const id = method === 'initialize' ? randomUUID() : typeof given === 'string' ? given.slice(0, 64) : '';
    const session = take(id);
    if (method === 'initialize') res.setHeader('mcp-session-id', id);
    // It comes in a request of its own, whose server knows nothing of the one to cancel.
    if (method === 'notifications/cancelled') session.mode.cancelRequest(params?.requestId);
    const server = agentServer(app, session);
    const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
    res.on('close', () => {
      void transport.close();
      void server.close();
    });
    await server.connect(transport);
    await transport.handleRequest(req, res, body);
  };
}
