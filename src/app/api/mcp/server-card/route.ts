import { SERVER_CARD_TYPE, serverCard } from "@/lib/mcp/server-card";

// The Otto Jobs MCP Server Card (src/lib/mcp/server-card.ts). The same JSON until the next deploy, so the CDN keeps
// it a day and an hour in browsers, like the other public route handlers: no ISR entry, no database read. Public,
// read-only metadata, so any origin may read it (the extension asks for CORS on cards).
const CACHE = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400";
const CORS: Record<string, string> = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, If-None-Match",
  "Access-Control-Max-Age": "86400",
};

export function GET(): Response {
  return new Response(JSON.stringify(serverCard(), null, 2), {
    headers: { "Content-Type": SERVER_CARD_TYPE, "Cache-Control": CACHE, ...CORS },
  });
}

export function OPTIONS(): Response {
  return new Response(null, { status: 204, headers: { "Cache-Control": CACHE, ...CORS } });
}
