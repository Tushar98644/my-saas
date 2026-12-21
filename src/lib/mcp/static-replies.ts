import { OTTO_JOBS_CAPABILITIES, OTTO_JOBS_INSTRUCTIONS, ottoJobsIdentity } from "./identity";
import toolsList from "./tools-list.json";

// Most MCP traffic is handshakes: initialize, the initialized notification, tools/list and ping, and for 2026 clients
// server/discover and tools/list. Their answers never change between deploys, so the route sends them from here, byte for byte what the SDK sends, without loading the SDK,
// zod, the tool schemas or the database. Anything else, or anything unusual, goes to the SDK. static-replies.test.ts
// checks every answer here against the SDK's own; after changing a tool, run bun scripts/checks/mcp-tools-list.ts.

// The SDK's SUPPORTED_PROTOCOL_VERSIONS (2025-era revisions, negotiated by initialize), newest first.
export const LEGACY_PROTOCOL_VERSIONS: readonly string[] = [
  "2025-11-25",
  "2025-06-18",
  "2025-03-26",
  "2024-11-05",
  "2024-10-07",
];

// The SDK's only 2026-era revision, which asks server/discover instead of a handshake.
export const MODERN_PROTOCOL_VERSION = "2026-07-28";

const SSE_HEADERS = {
  "Content-Type": "text/event-stream",
  "Cache-Control": "no-cache, no-transform",
  Connection: "keep-alive",
  "X-Accel-Buffering": "no",
} as const;

const TOOLS_LIST = JSON.stringify(toolsList);

type Params = Record<string, unknown> | undefined;

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isClientInfo(value: unknown): boolean {
  return isObject(value) && typeof value.name === "string" && typeof value.version === "string";
}

function isEmpty(params: Params): boolean {
  return params === undefined || Object.keys(params).length === 0;
}

function speaksJson(req: Request): boolean {
  const accept = req.headers.get("accept") ?? "";
  const sent = (req.headers.get("content-type") ?? "").split(";")[0]!.trim().toLowerCase();
  return (
    accept.includes("application/json") &&
    accept.includes("text/event-stream") &&
    sent === "application/json"
  );
}

// A 2025-era POST the SDK's stateless fallback would take: no per-request envelope (_meta), no 2026 headers, and a
// protocol header, if any, that it accepts.
function plainLegacyPost(req: Request): boolean {
  const version = req.headers.get("mcp-protocol-version");
  return (
    speaksJson(req) &&
    (version === null || LEGACY_PROTOCOL_VERSIONS.includes(version)) &&
    !req.headers.has("mcp-method") &&
    !req.headers.has("mcp-name")
  );
}

function sse(id: string | number, resultJson: string): Response {
  const data = `{"result":${resultJson},"jsonrpc":"2.0","id":${JSON.stringify(id)}}`;
  return new Response(`event: message\ndata: ${data}\n\n`, { status: 200, headers: SSE_HEADERS });
}

function initializeResult(params: Params): string | null {
  if (
    typeof params?.protocolVersion !== "string" ||
    !isObject(params.capabilities) ||
    !isClientInfo(params.clientInfo)
  )
    return null;
  const requested = params.protocolVersion;
  return JSON.stringify({
    protocolVersion: LEGACY_PROTOCOL_VERSIONS.includes(requested)
      ? requested
      : LEGACY_PROTOCOL_VERSIONS[0],
    capabilities: OTTO_JOBS_CAPABILITIES,
    serverInfo: ottoJobsIdentity(),
    instructions: OTTO_JOBS_INSTRUCTIONS,
  });
}

// A 2026-era request: its headers repeat the method and the revision, and _meta says who is asking.
function plainModernPost(req: Request, method: string, params: Params): boolean {
  const meta = params?._meta;
  return (
    speaksJson(req) &&
    req.headers.get("mcp-protocol-version") === MODERN_PROTOCOL_VERSION &&
    req.headers.get("mcp-method") === method &&
    !req.headers.has("mcp-name") &&
    isObject(params) &&
    Object.keys(params).length === 1 &&
    isObject(meta) &&
    meta["io.modelcontextprotocol/protocolVersion"] === MODERN_PROTOCOL_VERSION &&
    isClientInfo(meta["io.modelcontextprotocol/clientInfo"]) &&
    isObject(meta["io.modelcontextprotocol/clientCapabilities"])
  );
}

function modernReply(method: string, id: string | number): Response | null {
  const answer =
    method === "tools/list"
      ? toolsList
      : method === "server/discover"
        ? {
            supportedVersions: [MODERN_PROTOCOL_VERSION],
            capabilities: OTTO_JOBS_CAPABILITIES,
            instructions: OTTO_JOBS_INSTRUCTIONS,
          }
        : null;
  if (!answer) return null;
  const result = {
    ...answer,
    resultType: "complete",
    ttlMs: 0,
    cacheScope: "private",
    _meta: { "io.modelcontextprotocol/serverInfo": ottoJobsIdentity() },
  };
  return Response.json({ result, jsonrpc: "2.0", id });
}

/** The answer to a static protocol step, or null when the SDK must answer. `message` is the parsed body. */
export function staticReply(req: Request, message: unknown): Response | null {
  if (!isObject(message) || message.jsonrpc !== "2.0" || typeof message.method !== "string")
    return null;
  const { id, method, params } = message;
  if (params !== undefined && !isObject(params)) return null;
  const replyId = typeof id === "string" || Number.isInteger(id) ? (id as string | number) : null;
  if (replyId !== null && plainModernPost(req, method, params)) return modernReply(method, replyId);
  if (!plainLegacyPost(req) || (params !== undefined && "_meta" in params)) return null;
  if (!("id" in message))
    return method.startsWith("notifications/") ? new Response(null, { status: 202 }) : null;
  if (replyId === null) return null;
  if (method === "initialize") {
    const result = initializeResult(params);
    return result === null ? null : sse(replyId, result);
  }
  if (!isEmpty(params)) return null;
  if (method === "tools/list") return sse(replyId, TOOLS_LIST);
  if (method === "ping") return sse(replyId, "{}");
  return null;
}
