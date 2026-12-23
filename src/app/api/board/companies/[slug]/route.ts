import { getDb } from "@/db/client";
import { boardCompany } from "@/features/board/lib/companies";
import {
  BAD_CACHE,
  boardAnswer,
  cachedFor,
  mayWorkOut,
  redirectTo,
  untilNextRun,
} from "@/features/board/lib/http";
import { isSlug } from "@/features/jobs/lib/companies/public-pages";
import { withApiLocale } from "@/lib/api/localize";
import { fail, ok } from "@/lib/api/respond";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const missing = "That company has no open jobs here.";

// One company on the board: its open jobs counted by place, level, workplace and day, and similar companies. Its
// jobs are /api/board?company=<slug>. Cached like /api/board; never a link, a job source or a post.
export const GET = withApiLocale(async function GET(
  req: Request,
  context: { params: Promise<{ slug: string }> },
): Promise<Response> {
  const { slug } = await context.params;
  const lower = slug.toLowerCase();
  if (!isSlug(lower)) return fail("not_found", missing, 404, { "Cache-Control": BAD_CACHE });
  // A made-up query string misses the CDN's copy.
  if (lower !== slug || new URL(req.url).search) return redirectTo(`/api/board/companies/${lower}`);
  const failed = "Couldn't open that company. Please try again.";
  return boardAnswer({ name: "board.company", missing, failed }, async () => {
    await mayWorkOut(req);
    const company = await boardCompany(await getDb(), slug);
    return company && ok(company, cachedFor(await untilNextRun({})));
  });
});
