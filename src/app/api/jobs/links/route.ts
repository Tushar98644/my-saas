import { getDb } from "@/db/client";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { withApiLocale } from "@/lib/api/localize";
import { getCurrentUser } from "@/lib/auth/session";
import { listingIdOf } from "@/lib/job-feed/codes";
import { listingRows } from "@/lib/job-feed/records";
import { burstLimit } from "@/lib/burst-limit";
import { log } from "@/lib/log";
import { retryAfterHeader } from "@/lib/rate-limit";
import { requireProTool } from "../../pro-tools";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// A public job list (company pages, /startup-jobs) is the same cached page for everyone, so it prints no apply
// links (src/lib/job-feed/paywall.ts); a signed-in Pro member's browser asks here for the links of the rows shown.
const MAX_LINK_IDS = 100;
const PER_MINUTE = 30;

type JobLinksResponse = { ok: true; links: Record<string, string> };

export const GET = withApiLocale(async function GET(req: Request): Promise<Response> {
  try {
    const user = await getCurrentUser();
    if (!user) return fail("unauthorized", "Sign in to see apply links.", 401, NO_STORE);
    const locked = requireProTool(user, "jobs");
    if (locked) return locked;
    const limit = burstLimit(`jobs-links:user:${user.id}`, PER_MINUTE, 60_000);
    if (!limit.allowed) {
      return fail("rate_limited", "That's a lot at once. Try again in a minute.", 429, {
        ...NO_STORE,
        ...retryAfterHeader(limit.retryAfterMs),
      });
    }
    const asked = (new URL(req.url).searchParams.get("ids") ?? "").split(",").filter(Boolean);
    if (asked.length === 0 || asked.length > MAX_LINK_IDS)
      return fail("bad_request", "Those jobs didn't work.", 400, NO_STORE);
    const ids = [...new Set(asked.map(listingIdOf).filter((id): id is number => id !== null))];
    const rows = ids.length > 0 ? await listingRows(await getDb(), ids) : [];
    const links: Record<string, string> = {};
    for (const row of rows) if (row.url) links[row.id] = row.url;
    const response: Omit<JobLinksResponse, "ok"> = { links };
    return ok(response, { headers: NO_STORE });
  } catch (error) {
    log.error("jobs.links_failed", error);
    return fail("server_error", "Couldn't load the links. Please try again.", 500, NO_STORE);
  }
});
