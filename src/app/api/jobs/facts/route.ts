import { userRoute } from "@/features/auth/lib/user-route";
import { getDb } from "@/db/client";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { FACTS_MAX, jobFacts } from "@/features/board/lib/facts";
import { listingIdOf } from "@/features/jobs/lib/store/codes";
import { limitPerMinute } from "@/lib/api/limits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PER_MINUTE = 30;
const MAX_NAME_CHARS = 200;

const listed = (params: URLSearchParams, name: string): string[] => [
  ...new Set(
    params
      .getAll(name)
      .map((value) => value.trim())
      .filter(Boolean),
  ),
];

// Pay, workplace and company logo for the cards on My jobs (features/board/lib/facts.ts), at most 40 of each in one ask:
// GET ?id=<public id>&id=...&company=<name>&company=... Signed in only; never an apply link.
export const GET = userRoute(
  {
    signIn: "Sign in to see your saved jobs.",
    name: "jobs.facts",
    failed: "Couldn't load jobs right now. Please try again.",
  },
  async (user, req: Request) => {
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
    const limited = limitPerMinute(`jobs-facts:user:${user.id}`, PER_MINUTE);
    if (limited) return limited;
    return ok(await jobFacts(await getDb(), ids, companies), { headers: NO_STORE });
  },
);
