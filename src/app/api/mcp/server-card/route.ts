import { SERVER_CARD_TYPE, serverCard } from "@/lib/mcp/server-card";

// Public, read-only metadata, so any origin may read it.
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
