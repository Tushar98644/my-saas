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

// Every request the route answers itself, each with the SDK's answer to compare.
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
    name: "ping",
    body: { jsonrpc: "2.0", id: 9, method: "ping" },
    headers: { "mcp-protocol-version": "2025-03-26" },
  },
  { name: "initialized", body: { jsonrpc: "2.0", method: "notifications/initialized" } },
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
];

// Requests the route must leave to the SDK.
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
    name: "2026 envelope that doesn't say who is asking",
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

  // An open stream holds a function until it times out.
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
