import { getDb } from "@/db/client";
import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { boardCompany } from "@/lib/board/companies";
import { BAD_CACHE, BOARD_CACHE, limitBoard, REDIRECT_CACHE } from "@/lib/board/http";
import { isSlug } from "@/lib/job-feed/public-pages";
import { log } from "@/lib/log";
import { retryAfterHeader, waitText } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// One company on the board: its open jobs counted by place, level, workplace and day, and similar companies. Its
// jobs are /api/board?company=<slug>. Cached like /api/board; never a link, a job source or a post.
export const GET = withApiLocale(async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const slug = (await context.params).slug;
  const lower = slug.toLowerCase();
  if (!isSlug(lower))
    return fail("not_found", "That company has no open jobs here.", 404, {
      "Cache-Control": BAD_CACHE,
    });
  if (lower !== slug)
    return new Response(null, {
      status: 308,
      headers: { Location: `/api/board/companies/${lower}`, "Cache-Control": REDIRECT_CACHE },
    });
  try {
    const hit = await limitBoard(req);
    if (hit)
      return fail(
        "rate_limited",
        `That's a lot at once. Try again in ${waitText(hit.retryAfterMs)}.`,
        429,
        { ...NO_STORE, ...retryAfterHeader(hit.retryAfterMs) },
      );
    const company = await boardCompany(await getDb(), slug);
    if (!company)
      return fail("not_found", "That company has no open jobs here.", 404, {
        "Cache-Control": BAD_CACHE,
      });
    return ok(company, { headers: { "Cache-Control": BOARD_CACHE } });
  } catch (error) {
    log.error("board.company_failed", error);
    return fail("server_error", "Couldn't open that company. Please try again.", 500, NO_STORE);
  }
});
