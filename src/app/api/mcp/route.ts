import { burstAllowed } from "@/lib/limits/burst-limit";
import { clientIp, ipBucket } from "@/lib/http";
import { log } from "@/lib/log";
import { staticReply } from "@/lib/mcp/static-replies";
import { MINUTE_MS, retryAfterHeader } from "@/lib/time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

// A public, read-only endpoint with no cookies or credentials, so any page may call it.
const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, GET, DELETE, OPTIONS",
  "Access-Control-Allow-Headers":
    "Content-Type, Accept, Authorization, MCP-Protocol-Version, Mcp-Session-Id, Mcp-Method, Mcp-Name, Last-Event-ID",
  "Access-Control-Expose-Headers": "MCP-Protocol-Version",
  "Access-Control-Max-Age": "86400",
};

const MCP_LIMITS = {
  // Tool calls per network a minute; Claude and ChatGPT share a few egress addresses, so it stays generous.
  callsPerMinute: 60,
  // Every request, counted in memory first so a flood never reaches the database.
  burstPerMinute: 240,
  // Calls that name an AI platform (Claude, ChatGPT): many people's calls share one of its addresses. The name can be
  // faked, so the ceiling stays per address and the database search's own cost bounds it.
  platformCallsPerMinute: 600,
  platformBurstPerMinute: 1200,
  maxBodyBytes: 64 * 1024,
} as const;

const KNOWN_ORIGINS =
  /^https:\/\/(?:[\w-]+\.)*(?:ottosensei\.com|claude\.ai|claude\.com|anthropic\.com|chatgpt\.com|openai\.com)$|^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/;

// Only light modules load at the top: a cold start that only shakes hands never loads the SDK, the tool schemas or
// the database. Tool calls and anything unusual load them here, once per instance.
const sdk = () => import("@/lib/mcp/handler").then((module) => module.handler);

function withCors(res: Response): Response {
  const headers = new Headers(res.headers);
  for (const [name, value] of Object.entries(CORS)) headers.set(name, value);
  if (!headers.has("cache-control")) headers.set("Cache-Control", "no-store");
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers });
}

function rpcError(
  id: unknown,
  code: number,
  message: string,
  status: number,
  headers: Record<string, string> = {},
): Response {
  const replyId = typeof id === "string" || typeof id === "number" ? id : null;
  return withCors(
    Response.json(
      { jsonrpc: "2.0", id: replyId, error: { code, message } },
      { status, headers: { "Cache-Control": "no-store", ...headers } },
    ),
  );
}

function parseBody(body: string): { ok: true; value: unknown } | { ok: false } {
  try {
    return { ok: true, value: JSON.parse(body) };
  } catch {
    return { ok: false };
  }
}

// Unknown origins pass: strict checks reject real hosts, and nothing here acts for a signed-in person.
function noteOrigin(req: Request): void {
  const origin = req.headers.get("origin");
  if (origin && !KNOWN_ORIGINS.test(origin))
    log.info("mcp.unknown_origin", { origin: origin.slice(0, 100) });
}

// The key holds the IP address, so only the error goes to the log, and a broken limiter never blocks a call.
async function callAllowed(
  bucket: string,
  platform: boolean,
): Promise<{ allowed: boolean; retryAfterMs: number }> {
  try {
    const { rateLimit } = await import("@/lib/limits/rate-limit");
    return platform
      ? await rateLimit(`mcp:ai:${bucket}`, MCP_LIMITS.platformCallsPerMinute, MINUTE_MS)
      : await rateLimit(`mcp:ip:${bucket}`, MCP_LIMITS.callsPerMinute, MINUTE_MS);
  } catch (error) {
    log.warn("mcp.rate_limit_unavailable", {}, error);
    return { allowed: true, retryAfterMs: 0 };
  }
}

// Claude's and ChatGPT's connector calls name themselves in the user agent.
const AI_PLATFORM = /\b(?:Claude-User|ClaudeBot-MCP|anthropic|ChatGPT-User|OpenAI|openai-mcp)\b/i;

function fromPlatform(req: Request): boolean {
  return AI_PLATFORM.test(req.headers.get("user-agent") ?? "");
}

const SLOW_DOWN = "Too many requests from this network. Try again in a minute.";

export async function POST(req: Request): Promise<Response> {
  noteOrigin(req);
  const bucket = ipBucket(clientIp(req));
  const platform = fromPlatform(req);
  const burst = platform ? MCP_LIMITS.platformBurstPerMinute : MCP_LIMITS.burstPerMinute;
  if (!burstAllowed(`mcp:${platform ? "ai:" : ""}${bucket}`, burst, MINUTE_MS))
    return rpcError(null, -32000, SLOW_DOWN, 429, retryAfterHeader(MINUTE_MS));
  if (Number(req.headers.get("content-length") ?? "0") > MCP_LIMITS.maxBodyBytes)
    return rpcError(null, -32600, "Request is too large.", 413);
  try {
    const body = await req.text();
    if (Buffer.byteLength(body) > MCP_LIMITS.maxBodyBytes)
      return rpcError(null, -32600, "Request is too large.", 413);
    // The SDK gets this same parsed value, so the limit below sees exactly the message that runs.
    const parsed = parseBody(body);
    if (!parsed.ok)
      return rpcError(null, -32700, "Parse error: the request body is not valid JSON.", 400);
    // Batches were dropped from MCP in 2025-06-18, and one would carry many tool calls past the limit.
    if (Array.isArray(parsed.value))
      return rpcError(
        null,
        -32600,
        "Batch requests are not supported. Send one JSON-RPC message per request.",
        400,
      );
    const fast = staticReply(req, parsed.value);
    const message = (parsed.value ?? {}) as { id?: unknown; method?: unknown };
    log.info("mcp.rpc", {
      method: typeof message.method === "string" ? message.method.slice(0, 40) : null,
      fast: fast !== null,
    });
    if (fast) return withCors(fast);
    if (message.method === "tools/call") {
      const limit = await callAllowed(bucket, platform);
      if (!limit.allowed)
        return rpcError(message.id, -32000, SLOW_DOWN, 429, retryAfterHeader(limit.retryAfterMs));
    }
    const headers = new Headers(req.headers);
    headers.delete("content-length");
    const forwarded = new Request(req.url, { method: "POST", headers, body });
    return withCors(await (await sdk()).fetch(forwarded, { parsedBody: parsed.value }));
  } catch (error) {
    log.error("mcp.failed", error);
    return rpcError(null, -32603, "Otto Jobs couldn't answer. Try again in a minute.", 500);
  }
}

// Stateless serving has no stream or session to open or end: the SDK's own 405, without loading it.
function methodNotAllowed(): Response {
  return rpcError(null, -32000, "Method not allowed.", 405, { Allow: "POST, OPTIONS" });
}

export function GET(): Response {
  return methodNotAllowed();
}

export function DELETE(): Response {
  return methodNotAllowed();
}

export function OPTIONS(): Response {
  return new Response(null, { status: 204, headers: { ...CORS, "Cache-Control": "no-store" } });
}
