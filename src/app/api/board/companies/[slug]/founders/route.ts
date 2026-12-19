import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { getCurrentUser } from "@/lib/auth/session";
import { boardFounders } from "@/lib/board/companies";
import { limitBoard } from "@/lib/board/http";
import { seesFullJobs } from "@/lib/job-feed/paywall";
import { isSlug } from "@/lib/job-feed/public-pages";
import { log } from "@/lib/log";
import { retryAfterHeader, waitText } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// A company's founders: names, roles and public profiles for a signed-in Pro account, only their number for anyone
// else. It depends on who asks, so no cache keeps it (the company's own answer, cached for all, has the number).
export const GET = withApiLocale(async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const slug = (await context.params).slug;
  if (!isSlug(slug)) return fail("not_found", "That company has no open jobs here.", 404, NO_STORE);
  try {
    const hit = await limitBoard(req);
    if (hit)
      return fail(
        "rate_limited",
        `That's a lot at once. Try again in ${waitText(hit.retryAfterMs)}.`,
        429,
        { ...NO_STORE, ...retryAfterHeader(hit.retryAfterMs) },
      );
    const user = await getCurrentUser();
    return ok({ founders: await boardFounders(slug, seesFullJobs(user)) }, { headers: NO_STORE });
  } catch (error) {
    log.error("board.founders_failed", error);
    return fail("server_error", "Couldn't open that company. Please try again.", 500, NO_STORE);
  }
});
