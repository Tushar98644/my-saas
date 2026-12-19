import { getDb } from "@/db/client";
import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { boardSuggest } from "@/lib/board/suggest";
import { BAD_CACHE, BOARD_CACHE, limitBoard, REDIRECT_CACHE } from "@/lib/board/http";
import { parseSuggestQuery } from "@/lib/board/query";
import { log } from "@/lib/log";
import { retryAfterHeader, waitText } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// What the board's search boxes offer while typing (lib/board/suggest.ts): roles and companies, or places, with the
// number of jobs each search gives. The same for everyone and cached like /api/board; a query not in canonical form
// is sent to the one that is.

export const GET = withApiLocale(async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const parsed = parseSuggestQuery(url.searchParams);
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
    const response = await boardSuggest(await getDb(), parsed.query);
    log.info("board.suggest_served", {
      items: response.items.length,
      ms: Math.round(performance.now() - started),
    });
    return ok(response, { headers: { "Cache-Control": BOARD_CACHE } });
  } catch (error) {
    log.error("board.suggest_failed", error);
    return fail(
      "server_error",
      "Couldn't load suggestions right now. Please try again.",
      500,
      NO_STORE,
    );
  }
});
