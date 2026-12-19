import { getDb } from "@/db/client";
import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { boardCompanies } from "@/lib/board/companies";
import { BAD_CACHE, BOARD_CACHE, limitBoard, REDIRECT_CACHE } from "@/lib/board/http";
import { parseCompaniesQuery } from "@/lib/board/query";
import { log } from "@/lib/log";
import { retryAfterHeader, waitText } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// The board's companies: every company with open jobs, by name words and region, 24 a page. Cached like
// /api/board, and a query not in canonical form is sent to the one that is. A company's jobs are
// /api/board?company=<slug>.

export const GET = withApiLocale(async function GET(req: Request): Promise<Response> {
  const url = new URL(req.url);
  const parsed = parseCompaniesQuery(url.searchParams);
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
    const response = await boardCompanies(await getDb(), parsed.query);
    log.info("board.companies_served", {
      total: response.total,
      ms: Math.round(performance.now() - started),
    });
    return ok(response, { headers: { "Cache-Control": BOARD_CACHE } });
  } catch (error) {
    log.error("board.companies_failed", error);
    return fail(
      "server_error",
      "Couldn't load companies right now. Please try again.",
      500,
      NO_STORE,
    );
  }
});
