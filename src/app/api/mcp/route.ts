import { BlockList, isIPv4 } from "node:net";
import { burstAllowed, burstLimit } from "@/lib/limits/burst-limit";
import { clientNetwork } from "@/lib/http";
import { pastCeiling } from "@/lib/limits/ceiling";
import { log } from "@/lib/log";
import { staticReply } from "@/lib/mcp/static-replies";
import { DAY_MS, HOUR_MS, MINUTE_MS, retryAfterHeader } from "@/lib/time";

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
  // Ten jobs a call, so this is also how fast the list could be copied from here.
  calls: { minute: 20, hour: 60, day: 200 },
  burstPerMinute: 60,
  // Claude's own servers, which many people's calls share.
  claudeCalls: { minute: 100, hour: 100, day: 500 },
  claudeBurstPerMinute: 300,
  maxBodyBytes: 64 * 1024,
} as const;

const KNOWN_ORIGINS =
  /^https:\/\/(?:[\w-]+\.)*(?:ottosensei\.com|claude\.ai|claude\.com|anthropic\.com|chatgpt\.com|openai\.com)$|^https?:\/\/(?:localhost|127\.0\.0\.1)(?::\d+)?$/;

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

function noteOrigin(req: Request): void {
  const origin = req.headers.get("origin");
  if (origin && !KNOWN_ORIGINS.test(origin))
    log.info("mcp.unknown_origin", { origin: origin.slice(0, 100) });
}

// In memory: the answers come from files, so a database write would cost more than the call.
function callLimit(bucket: string, claude: boolean) {
  const most = claude ? MCP_LIMITS.claudeCalls : MCP_LIMITS.calls;
  const key = `mcp:call:${bucket}`;
  const minute = burstLimit(key, most.minute, MINUTE_MS);
  if (!minute.allowed) return minute;
  const hour = burstLimit(`${key}:hour`, most.hour, HOUR_MS);
  return hour.allowed ? burstLimit(`${key}:day`, most.day, DAY_MS) : hour;
}

// The addresses Claude calls from (platform.claude.com/docs/en/api/ip-addresses).
const CLAUDE = new BlockList();
CLAUDE.addSubnet("160.79.104.0", 21);
CLAUDE.addSubnet("153.61.208.0", 20);

const isClaude = (address: string) => isIPv4(address) && CLAUDE.check(address);

const SLOW_DOWN = "Too many requests from this network. Try again later.";
const BUSY = "Otto Jobs has answered as much as it can for now. Try again later.";

export async function POST(req: Request): Promise<Response> {
  noteOrigin(req);
  const bucket = clientNetwork(req);
  const claude = isClaude(bucket);
  const burst = claude ? MCP_LIMITS.claudeBurstPerMinute : MCP_LIMITS.burstPerMinute;
  if (!burstAllowed(`mcp:${bucket}`, burst, MINUTE_MS))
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
    // MCP dropped batches in 2025-06-18, and one would carry many tool calls past the limit.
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
      const limit = callLimit(bucket, claude);
      if (!limit.allowed)
        return rpcError(message.id, -32000, SLOW_DOWN, 429, retryAfterHeader(limit.retryAfterMs));
      const shut = await pastCeiling(claude ? "claude" : "mcp", bucket);
      if (shut !== null) return rpcError(message.id, -32000, BUSY, 429, retryAfterHeader(shut));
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
