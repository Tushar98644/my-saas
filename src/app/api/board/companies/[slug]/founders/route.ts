import { getCurrentUser } from "@/features/auth/lib/session";
import { boardFounders } from "@/features/board/lib/companies";
import { boardAnswer, mayWorkOut } from "@/features/board/lib/http";
import { seesFullJobs } from "@/features/jobs/lib/match/paywall";
import { isSlug } from "@/features/jobs/lib/companies/public-pages";
import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE, ok } from "@/lib/api/respond";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// A company's founders: names, roles and public profiles for a signed-in Pro account, only their number for anyone
// else. It depends on who asks, so no cache keeps it (the company's own answer, cached for all, has the number).
export const GET = withApiLocale(async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const { slug } = await context.params;
  if (!isSlug(slug)) return fail("not_found", "That company has no open jobs here.", 404, NO_STORE);
  const failed = "Couldn't open that company. Please try again.";
  return boardAnswer({ name: "board.founders", failed }, async () => {
    await mayWorkOut(req);
    const user = await getCurrentUser();
    return ok({ founders: await boardFounders(slug, seesFullJobs(user)) }, { headers: NO_STORE });
  });
});
