import { OTTO_JOBS_INSTRUCTIONS, ottoJobsIdentity } from "./identity";
import toolsList from "./tools-list.json";

// Most MCP traffic is handshakes: initialize, the initialized notification, tools/list and ping. Their answers never
// change between deploys, so the route sends them from here, byte for byte what the SDK sends, without loading the SDK,
// zod, the tool schemas or the database. Anything else, or anything unusual, goes to the SDK. static-replies.test.ts
// checks every answer here against the SDK's own; after changing a tool, run bun scripts/mcp-tools-list.ts.

// The SDK's SUPPORTED_PROTOCOL_VERSIONS (2025-era revisions, negotiated by initialize), newest first.
export const LEGACY_PROTOCOL_VERSIONS: readonly string[] = [
  "2025-11-25",
  "2025-06-18",
  "2025-03-26",
  "2024-11-05",
  "2024-10-07",
];

const CAPABILITIES = { tools: { listChanged: true } };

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

function isEmpty(params: Params): boolean {
  return params === undefined || Object.keys(params).length === 0;
}

function isJsonContentType(header: string | null): boolean {
  return (header ?? "").split(";")[0]!.trim().toLowerCase() === "application/json";
}

// A 2025-era POST the SDK's stateless fallback would take: no per-request envelope (_meta), no 2026 headers, and a
// protocol header, if any, that it accepts.
function plainLegacyPost(req: Request): boolean {
  const accept = req.headers.get("accept") ?? "";
  const version = req.headers.get("mcp-protocol-version");
  return (
    accept.includes("application/json") &&
    accept.includes("text/event-stream") &&
    isJsonContentType(req.headers.get("content-type")) &&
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
  const clientInfo = params?.clientInfo;
  if (
    typeof params?.protocolVersion !== "string" ||
    !isObject(params.capabilities) ||
    !isObject(clientInfo) ||
    typeof clientInfo.name !== "string" ||
    typeof clientInfo.version !== "string"
  )
    return null;
  const requested = params.protocolVersion;
  return JSON.stringify({
    protocolVersion: LEGACY_PROTOCOL_VERSIONS.includes(requested)
      ? requested
      : LEGACY_PROTOCOL_VERSIONS[0],
    capabilities: CAPABILITIES,
    serverInfo: ottoJobsIdentity(),
    instructions: OTTO_JOBS_INSTRUCTIONS,
  });
}

/** The answer to a static protocol step, or null when the SDK must answer. `message` is the parsed body. */
export function staticReply(req: Request, message: unknown): Response | null {
  if (!isObject(message) || message.jsonrpc !== "2.0" || typeof message.method !== "string")
    return null;
  if (!plainLegacyPost(req)) return null;
  const { method, params } = message;
  if (params !== undefined && (!isObject(params) || "_meta" in params)) return null;
  if (!("id" in message))
    return method.startsWith("notifications/") ? new Response(null, { status: 202 }) : null;
  const id = message.id;
  if (typeof id !== "string" && !Number.isInteger(id)) return null;
  const replyId = id as string | number;
  if (method === "initialize") {
    const result = initializeResult(params);
    return result === null ? null : sse(replyId, result);
  }
  if (!isEmpty(params)) return null;
  if (method === "tools/list") return sse(replyId, TOOLS_LIST);
  if (method === "ping") return sse(replyId, "{}");
  return null;
}
