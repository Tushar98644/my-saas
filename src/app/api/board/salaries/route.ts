import { getDb } from "@/db/client";
import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { BAD_CACHE, BOARD_CACHE, limitBoard, REDIRECT_CACHE } from "@/lib/board/http";
import { parseSalariesQuery } from "@/lib/board/query";
import { salariesPage, type SalariesResponse } from "@/lib/board/salaries";
import { log } from "@/lib/log";
import { retryAfterHeader, waitText } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// What the board's open jobs pay (src/lib/board/salaries.ts): counts and medians in one currency, the same answer
// for everyone, kept by the CDN like /api/board; a query not in canonical form is sent to the one that is. Never a
// job, an apply link, a post or a source.

export const GET = withApiLocale(async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const parsed = parseSalariesQuery(url.searchParams);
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
      log.info("board.salaries_rate_limited", {});
      return fail(
        "rate_limited",
        `That's a lot at once. Try again in ${waitText(hit.retryAfterMs)}.`,
        429,
        { ...NO_STORE, ...retryAfterHeader(hit.retryAfterMs) },
      );
    }
    const started = performance.now();
    const response: SalariesResponse = await salariesPage(await getDb(), parsed.query);
    log.info("board.salaries_served", {
      n: response.n,
      ms: Math.round(performance.now() - started),
    });
    return ok(response, { headers: { "Cache-Control": BOARD_CACHE } });
  } catch (error) {
    log.error("board.salaries_failed", error);
    return fail(
      "server_error",
      "Couldn't load salaries right now. Please try again.",
      500,
      NO_STORE,
    );
  }
});
