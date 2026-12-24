import { SUPPORTED_PROTOCOL_VERSIONS } from "@modelcontextprotocol/server";
import { describe, expect, it } from "vitest";
import { handler } from "./handler";
import { sdkToolsList } from "./sdk-tools-list";
import { LEGACY_PROTOCOL_VERSIONS, MODERN_PROTOCOL_VERSION, staticReply } from "./static-replies";
import toolsList from "./tools-list.json";

const ACCEPT = "application/json, text/event-stream";
const INIT = { capabilities: {}, clientInfo: { name: "vitest", version: "1" } };
const META = {
  "io.modelcontextprotocol/protocolVersion": MODERN_PROTOCOL_VERSION,
  "io.modelcontextprotocol/clientInfo": INIT.clientInfo,
  "io.modelcontextprotocol/clientCapabilities": {},
};
const modern = (method: string, params: Record<string, unknown> = { _meta: META }) => ({
  body: { jsonrpc: "2.0", id: 4, method, params },
  headers: { "mcp-protocol-version": MODERN_PROTOCOL_VERSION, "mcp-method": method },
});
const OLDER = "2025-06-18";
const VERSION_KEY = "io.modelcontextprotocol/protocolVersion";
const NAMELESS = {
  [VERSION_KEY]: MODERN_PROTOCOL_VERSION,
  "io.modelcontextprotocol/clientCapabilities": {},
};
const stamped = (version: string) => ({ ...META, [VERSION_KEY]: version });
const initialize = (params: Record<string, unknown> = {}) => ({
  jsonrpc: "2.0",
  id: 1,
  method: "initialize",
  params: { protocolVersion: OLDER, ...INIT, ...params },
});
const listTools = (params?: Record<string, unknown>) => ({
  jsonrpc: "2.0",
  id: 7,
  method: "tools/list",
  ...(params ? { params } : {}),
});

function request(body: unknown, headers: Record<string, string> = {}): Request {
  return new Request("http://localhost/api/mcp", {
    method: "POST",
    headers: { "content-type": "application/json", accept: ACCEPT, ...headers },
    body: JSON.stringify(body),
  });
}

async function snapshot(res: Response) {
  return { status: res.status, headers: [...res.headers].sort(), body: await res.text() };
}

const ANSWERED: { name: string; body: unknown; headers?: Record<string, string> }[] = [
  ...LEGACY_PROTOCOL_VERSIONS.map((version) => ({
    name: `initialize ${version}`,
    body: {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: version, ...INIT },
    },
  })),
  {
    name: "initialize with an unknown version gets the newest",
    body: {
      jsonrpc: "2.0",
      id: "x-1",
      method: "initialize",
      params: { protocolVersion: "2023-01-01", ...INIT },
    },
  },
  {
    name: "initialize with client capabilities",
    body: {
      jsonrpc: "2.0",
      id: 0,
      method: "initialize",
      params: {
        protocolVersion: "2025-06-18",
        capabilities: { roots: { listChanged: true } },
        clientInfo: { name: "c", version: "2" },
      },
    },
    headers: { "content-type": "application/json; charset=utf-8" },
  },
  { name: "initialize with a progress token", body: initialize({ _meta: { progressToken: 1 } }) },
  {
    name: "initialize under an envelope that names an older version",
    body: initialize({ _meta: stamped(OLDER) }),
  },
  {
    name: "initialize under an envelope that names only an older version",
    body: initialize({ _meta: { [VERSION_KEY]: OLDER } }),
    headers: { "mcp-protocol-version": OLDER },
  },
  {
    name: "initialize that asks for the 2026 version",
    body: initialize({ protocolVersion: MODERN_PROTOCOL_VERSION }),
  },
  {
    name: "initialize with the 2026 headers",
    body: initialize(),
    headers: { "mcp-protocol-version": OLDER, "mcp-method": "initialize" },
  },
  ...LEGACY_PROTOCOL_VERSIONS.map((version) => ({
    name: `tools/list ${version}`,
    body: { jsonrpc: "2.0", id: 7, method: "tools/list" },
    headers: { "mcp-protocol-version": version },
  })),
  {
    name: "tools/list, no header, empty params",
    body: { jsonrpc: "2.0", id: "a", method: "tools/list", params: {} },
  },
  {
    name: "tools/list with a progress token and a key of the client's own",
    body: listTools({ _meta: { progressToken: "p", vendor: { trace: 1 } } }),
  },
  {
    name: "tools/list with envelope keys that name no version",
    body: listTools({ _meta: { "io.modelcontextprotocol/clientInfo": INIT.clientInfo } }),
  },
  {
    name: "tools/list with the 2026 headers",
    body: listTools(),
    headers: { "mcp-protocol-version": OLDER, "mcp-method": "tools/list", "mcp-name": "x" },
  },
  {
    name: "ping",
    body: { jsonrpc: "2.0", id: 9, method: "ping" },
    headers: { "mcp-protocol-version": "2025-03-26" },
  },
  {
    name: "ping with an empty _meta",
    body: { jsonrpc: "2.0", id: 9, method: "ping", params: { _meta: {} } },
  },
  { name: "initialized", body: { jsonrpc: "2.0", method: "notifications/initialized" } },
  {
    name: "initialized with _meta and the 2026 headers",
    body: { jsonrpc: "2.0", method: "notifications/initialized", params: { _meta: {} } },
    headers: { "mcp-protocol-version": OLDER, "mcp-method": "notifications/initialized" },
  },
  {
    name: "cancelled",
    body: { jsonrpc: "2.0", method: "notifications/cancelled", params: { requestId: 3 } },
    headers: { "mcp-protocol-version": "2025-11-25" },
  },
  { name: "2026 server/discover", ...modern("server/discover") },
  { name: "2026 tools/list", ...modern("tools/list") },
  {
    name: "2026 tools/list with a trace",
    ...modern("tools/list", { _meta: { ...META, progressToken: "p" } }),
  },
  {
    name: "2026 server/discover from a nameless client",
    ...modern("server/discover", { _meta: NAMELESS }),
  },
  { name: "2026 tools/list from a nameless client", ...modern("tools/list", { _meta: NAMELESS }) },
  {
    name: "2026 tools/list with a name header",
    ...modern("tools/list"),
    headers: { ...modern("tools/list").headers, "mcp-name": "x" },
  },
];

const INITIALIZED = { jsonrpc: "2.0", method: "notifications/initialized" };
const STAMPED: {
  name: string;
  plain: Record<string, unknown>;
  meta: Record<string, unknown>;
  headers?: Record<string, string>;
}[] = [
  ...LEGACY_PROTOCOL_VERSIONS.flatMap((version) => [
    {
      name: `initialized ${version}`,
      plain: INITIALIZED,
      meta: stamped(version),
      headers: { "mcp-protocol-version": version },
    },
    {
      name: `tools/list ${version}`,
      plain: listTools(),
      meta: stamped(version),
      headers: { "mcp-protocol-version": version },
    },
  ]),
  { name: "tools/list without a version header", plain: listTools(), meta: stamped(OLDER) },
  {
    name: "tools/list with a progress token and the 2026 headers",
    plain: listTools(),
    meta: { ...stamped(OLDER), progressToken: 3 },
    headers: { "mcp-protocol-version": OLDER, "mcp-method": "tools/list" },
  },
  {
    name: "ping",
    plain: { jsonrpc: "2.0", id: "p", method: "ping" },
    meta: stamped(OLDER),
    headers: { "mcp-protocol-version": OLDER },
  },
  {
    name: "initialized that names only the version",
    plain: INITIALIZED,
    meta: { [VERSION_KEY]: OLDER },
  },
];

const LEFT: { name: string; body: unknown; headers?: Record<string, string> }[] = [
  {
    name: "tool call",
    body: {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "search", arguments: { query: "x" } },
    },
  },
  {
    name: "no event-stream accept",
    body: { jsonrpc: "2.0", id: 1, method: "tools/list" },
    headers: { accept: "application/json" },
  },
  {
    name: "text body",
    body: { jsonrpc: "2.0", id: 1, method: "tools/list" },
    headers: { "content-type": "text/plain" },
  },
  {
    name: "unknown version header",
    body: { jsonrpc: "2.0", id: 1, method: "tools/list" },
    headers: { "mcp-protocol-version": "2099-01-01" },
  },
  {
    name: "2026 envelope without the client's capabilities",
    ...modern("tools/list", {
      _meta: { "io.modelcontextprotocol/protocolVersion": MODERN_PROTOCOL_VERSION },
    }),
  },
  {
    name: "2026 request whose header names another method",
    ...modern("tools/list"),
    headers: { "mcp-protocol-version": MODERN_PROTOCOL_VERSION, "mcp-method": "tools/call" },
  },
  { name: "2026 paged tools/list", ...modern("tools/list", { _meta: META, cursor: "a" }) },
  { name: "2026 tool call", ...modern("tools/call", { _meta: META, name: "search" }) },
  {
    name: "paged tools/list",
    body: { jsonrpc: "2.0", id: 1, method: "tools/list", params: { cursor: "a" } },
  },
  {
    name: "2026 envelope with a broken client name",
    ...modern("tools/list", {
      _meta: { ...META, "io.modelcontextprotocol/clientInfo": { name: 1 } },
    }),
  },
  {
    name: "2026 envelope with a broken progress token",
    ...modern("tools/list", { _meta: { ...NAMELESS, progressToken: {} } }),
  },
  {
    name: "tool call under an envelope that names an older version",
    body: {
      jsonrpc: "2.0",
      id: 1,
      method: "tools/call",
      params: { name: "search", arguments: { query: "x" }, _meta: stamped(OLDER) },
    },
    headers: { "mcp-protocol-version": OLDER },
  },
  {
    name: "envelope whose older version is not the header's",
    body: listTools({ _meta: stamped(OLDER) }),
    headers: { "mcp-protocol-version": "2025-03-26" },
  },
  {
    name: "envelope with an older version under another method's header",
    body: listTools({ _meta: stamped(OLDER) }),
    headers: { "mcp-method": "tools/call" },
  },
  {
    name: "request whose older envelope has no client capabilities",
    body: listTools({ _meta: { [VERSION_KEY]: OLDER } }),
  },
  {
    name: "envelope with a version nobody serves",
    body: listTools({ _meta: stamped("2024-01-01") }),
  },
  { name: "broken progress token", body: listTools({ _meta: { progressToken: {} } }) },
  {
    name: "task metadata",
    body: listTools({ _meta: { "io.modelcontextprotocol/related-task": { taskId: "t" } } }),
  },
  { name: "_meta that is not an object", body: listTools({ _meta: null }) },
  { name: "null id", body: { jsonrpc: "2.0", id: null, method: "ping" } },
  { name: "fractional id", body: { jsonrpc: "2.0", id: 1.5, method: "ping" } },
  { name: "no jsonrpc", body: { id: 1, method: "ping" } },
  {
    name: "initialize without clientInfo",
    body: {
      jsonrpc: "2.0",
      id: 1,
      method: "initialize",
      params: { protocolVersion: "2025-11-25", capabilities: {} },
    },
  },
  { name: "other method", body: { jsonrpc: "2.0", id: 1, method: "resources/list" } },
  {
    name: "request named like a notification",
    body: { jsonrpc: "2.0", id: 1, method: "notifications/initialized" },
  },
];

describe("MCP static replies", () => {
  it("keeps the SDK's protocol versions and tools/list", async () => {
    expect(LEGACY_PROTOCOL_VERSIONS).toEqual(SUPPORTED_PROTOCOL_VERSIONS);
    // Fails after a tool changes: run bun scripts/checks/mcp-tools-list.ts.
    expect(toolsList).toEqual(await sdkToolsList());
  });

  it.each(ANSWERED)("answers $name exactly as the SDK does", async ({ body, headers }) => {
    const fast = staticReply(request(body, headers), body);
    expect(fast).not.toBeNull();
    const sdk = await handler.fetch(request(body, headers), { parsedBody: body });
    expect(await snapshot(fast!)).toEqual(await snapshot(sdk));
  });

  it.each(STAMPED)(
    "answers $name under an envelope naming an older version, which the SDK refuses",
    async ({ plain, meta, headers }) => {
      const body = { ...plain, params: { _meta: meta } };
      const refused = await handler.fetch(request(body, headers), { parsedBody: body });
      expect(refused.status).toBe(400);
      expect(await refused.json()).toMatchObject({
        error: {
          code: -32022,
          message: `Unsupported protocol version: ${String(meta[VERSION_KEY])}`,
        },
      });
      const sdk = await handler.fetch(request(plain, headers), { parsedBody: plain });
      const fast = staticReply(request(body, headers), body);
      expect(fast).not.toBeNull();
      expect(await snapshot(fast!)).toEqual(await snapshot(sdk));
    },
  );

  it("refuses to hold a stream open for news it never sends", async () => {
    const { body, headers } = modern("subscriptions/listen", {
      _meta: META,
      notifications: { toolsListChanged: true },
    });
    const res = await handler.fetch(request(body, headers), { parsedBody: body });
    expect(await res.json()).toMatchObject({ id: 4, error: { code: -32603 } });
    const discover = staticReply(
      request(modern("server/discover").body, modern("server/discover").headers),
      modern("server/discover").body,
    );
    expect(await discover!.json()).toMatchObject({
      result: { capabilities: { tools: { listChanged: false } } },
    });
  });

  it.each(LEFT)("leaves $name to the SDK", ({ body, headers }) => {
    expect(staticReply(request(body, headers), body)).toBeNull();
  });
});
