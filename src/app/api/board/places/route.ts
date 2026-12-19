import { getDb } from "@/db/client";
import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { boardPlaces } from "@/lib/board/places";
import { BAD_CACHE, BOARD_CACHE, limitBoard, REDIRECT_CACHE } from "@/lib/board/http";
import { parsePlacesQuery } from "@/lib/board/query";
import { log } from "@/lib/log";
import { retryAfterHeader, waitText } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The Map page's cities and countries, for one search and its filters. Cached like /api/board, and a query not in
// canonical form is sent to the one that is.

export const GET = withApiLocale(async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const parsed = parsePlacesQuery(url.searchParams);
  if (!parsed.ok) return fail("bad_request", parsed.message, 400, { "Cache-Control": BAD_CACHE });
  if (url.search.replace(/^\?/, "") !== parsed.canonical) {
    const search = parsed.canonical ? `?${parsed.canonical}` : "";
    return new Response(null, {
      status: 308,
      headers: { Location: `${url.pathname}${search}`, "Cache-Control": REDIRECT_CACHE },
    });
  }
  try {
    const hit = await limitBoard(req);
    if (hit) {
      log.info("board.rate_limited", {});
      return fail(
        "rate_limited",
        `That's a lot at once. Try again in ${waitText(hit.retryAfterMs)}.`,
        429,
        { ...NO_STORE, ...retryAfterHeader(hit.retryAfterMs) },
      );
    }
    const started = performance.now();
    const response = await boardPlaces(await getDb(), parsed.query);
    log.info("board.places_served", {
      total: response.total,
      ms: Math.round(performance.now() - started),
    });
    return ok(response, { headers: { "Cache-Control": BOARD_CACHE } });
  } catch (error) {
    log.error("board.places_failed", error);
    return fail(
      "server_error",
      "Couldn't load the map right now. Please try again.",
      500,
      NO_STORE,
    );
  }
});
