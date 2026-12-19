import { getDb } from "@/db/client";
import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { boardPage, type BoardResponse } from "@/lib/board/board";
import { BAD_CACHE, BOARD_CACHE, limitBoard, REDIRECT_CACHE } from "@/lib/board/http";
import { parseBoardQuery } from "@/lib/board/query";
import { log } from "@/lib/log";
import { retryAfterHeader, waitText } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The public job board: anyone may search and filter every open job, with live facet counts. The same answer for
// everyone, so the CDN keeps each query for 15 minutes; a query not in canonical form is sent to the one that is,
// so equal queries share one entry. No apply links, board ids or post text (src/lib/job-feed/paywall.ts).

export const GET = withApiLocale(async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const parsed = parseBoardQuery(url.searchParams);
  if (!parsed.ok) return fail("bad_request", parsed.message, 400, { "Cache-Control": BAD_CACHE });
  if (url.search.replace(/^\?/, "") !== parsed.canonical) {
    const to = new URL(url.pathname, url);
    to.search = parsed.canonical;
    return new Response(null, {
      status: 308,
      headers: { Location: `${to.pathname}${to.search}`, "Cache-Control": REDIRECT_CACHE },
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
    const response: BoardResponse = await boardPage(await getDb(), parsed.query);
    log.info("board.served", {
      total: response.total,
      ms: Math.round(performance.now() - started),
    });
    return ok(response, { headers: { "Cache-Control": BOARD_CACHE } });
  } catch (error) {
    log.error("board.failed", error);
    return fail("server_error", "Couldn't load jobs right now. Please try again.", 500, NO_STORE);
  }
});
