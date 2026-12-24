import { OTTO_JOBS_CAPABILITIES, OTTO_JOBS_INSTRUCTIONS, ottoJobsIdentity } from "./identity";
import toolsList from "./tools-list.json";

// Byte for byte what the SDK sends; after changing a tool run bun scripts/checks/mcp-tools-list.ts.

export const LEGACY_PROTOCOL_VERSIONS: readonly string[] = [
  "2025-11-25",
  "2025-06-18",
  "2025-03-26",
  "2024-11-05",
  "2024-10-07",
];

export const MODERN_PROTOCOL_VERSION = "2026-07-28";

const VERSION_KEY = "io.modelcontextprotocol/protocolVersion";
const CLIENT_INFO_KEY = "io.modelcontextprotocol/clientInfo";
const CLIENT_CAPABILITIES_KEY = "io.modelcontextprotocol/clientCapabilities";
const RELATED_TASK_KEY = "io.modelcontextprotocol/related-task";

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

// The 2026 revision asks for the capabilities and leaves the client's name optional.
function isEnvelope(meta: Record<string, unknown>): boolean {
  const client = meta[CLIENT_INFO_KEY];
  return isObject(meta[CLIENT_CAPABILITIES_KEY]) && (client === undefined || isClientInfo(client));
}

function onlyMeta(params: Params): boolean {
  return params === undefined || Object.keys(params).every((key) => key === "_meta");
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

function plainLegacyPost(req: Request): boolean {
  const version = req.headers.get("mcp-protocol-version");
  return speaksJson(req) && (version === null || LEGACY_PROTOCOL_VERSIONS.includes(version));
}

// The SDK checks these two keys of any message's _meta and passes the rest through.
function plainMeta(meta: unknown): meta is Record<string, unknown> {
  if (!isObject(meta) || RELATED_TASK_KEY in meta) return false;
  const token = meta.progressToken;
  return token === undefined || typeof token === "string" || Number.isSafeInteger(token);
}

// The SDK refuses an envelope that names an older version, so a client had to send each message twice.
function olderEnvelope(
  req: Request,
  method: string,
  meta: Record<string, unknown>,
  complete: boolean,
): boolean {
  const version = meta[VERSION_KEY];
  const header = req.headers.get("mcp-protocol-version");
  const named = req.headers.get("mcp-method");
  return (
    typeof version === "string" &&
    LEGACY_PROTOCOL_VERSIONS.includes(version) &&
    (header === null || header === version) &&
    (named === null || named === method) &&
    (!complete || isEnvelope(meta))
  );
}

function legacyMeta(req: Request, method: string, params: Params, complete: boolean): boolean {
  if (params === undefined || !("_meta" in params)) return true;
  const meta = params._meta;
  return plainMeta(meta) && (!(VERSION_KEY in meta) || olderEnvelope(req, method, meta, complete));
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

function plainModernPost(req: Request, method: string, params: Params): boolean {
  const meta = params?._meta;
  return (
    speaksJson(req) &&
    req.headers.get("mcp-protocol-version") === MODERN_PROTOCOL_VERSION &&
    req.headers.get("mcp-method") === method &&
    isObject(params) &&
    Object.keys(params).length === 1 &&
    plainMeta(meta) &&
    meta[VERSION_KEY] === MODERN_PROTOCOL_VERSION &&
    isEnvelope(meta)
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

export function staticReply(req: Request, message: unknown): Response | null {
  if (!isObject(message) || message.jsonrpc !== "2.0" || typeof message.method !== "string")
    return null;
  const { id, method, params } = message;
  if (params !== undefined && !isObject(params)) return null;
  const replyId = typeof id === "string" || Number.isInteger(id) ? (id as string | number) : null;
  if (replyId !== null && plainModernPost(req, method, params)) return modernReply(method, replyId);
  const asks = "id" in message;
  if (!plainLegacyPost(req) || !legacyMeta(req, method, params, asks && method !== "initialize"))
    return null;
  if (!asks)
    return method.startsWith("notifications/") ? new Response(null, { status: 202 }) : null;
  if (replyId === null) return null;
  if (method === "initialize") {
    const result = initializeResult(params);
    return result === null ? null : sse(replyId, result);
  }
  if (!onlyMeta(params)) return null;
  if (method === "tools/list") return sse(replyId, TOOLS_LIST);
  if (method === "ping") return sse(replyId, "{}");
  return null;
}
