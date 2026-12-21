import { getDb } from "@/db/client";
import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { getCurrentUser } from "@/lib/auth/session";
import { FACTS_MAX, jobFacts } from "@/lib/board/facts";
import { listingIdOf } from "@/lib/job-feed/codes";
import { burstLimit } from "@/lib/burst-limit";
import { log } from "@/lib/log";
import { retryAfterHeader } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PER_MINUTE = 60;
const MAX_NAME_CHARS = 200;

const listed = (params: URLSearchParams, name: string): string[] => [
  ...new Set(
    params
      .getAll(name)
      .map((value) => value.trim())
      .filter(Boolean),
  ),
];

// Pay, workplace and company logo for the cards on My jobs (lib/board/facts.ts), at most 40 of each in one ask:
// GET ?id=<public id>&id=...&company=<name>&company=... Signed in only; never an apply link.
export const GET = withApiLocale(async function GET(req: Request): Promise<Response> {
  try {
    const user = await getCurrentUser();
    if (!user) return fail("unauthorized", "Sign in to see your saved jobs.", 401, NO_STORE);
    const params = new URL(req.url).searchParams;
    const ids = listed(params, "id").map((id) => id.toLowerCase());
    const companies = listed(params, "company");
    if (
      ids.length > FACTS_MAX ||
      companies.length > FACTS_MAX ||
      ids.some((id) => listingIdOf(id) === null) ||
      companies.some((name) => name.length > MAX_NAME_CHARS)
    )
      return fail("bad_request", `Send 1 to ${FACTS_MAX} job ids.`, 400, NO_STORE);
    const limit = burstLimit(`jobs-facts:user:${user.id}`, PER_MINUTE, 60_000);
    if (!limit.allowed)
      return fail("rate_limited", "That's a lot of searches at once. Try again in a minute.", 429, {
        ...NO_STORE,
        ...retryAfterHeader(limit.retryAfterMs),
      });
    return ok(await jobFacts(await getDb(), ids, companies), { headers: NO_STORE });
  } catch (error) {
    log.error("jobs.facts_failed", error);
    return fail("server_error", "Couldn't load jobs right now. Please try again.", 500, NO_STORE);
  }
});
