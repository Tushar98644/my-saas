import { getDb } from "@/db/client";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import type { SavedJobsResponse } from "@/lib/api/types";
import { getCurrentUser } from "@/lib/auth/session";
import { lockJobs, seesFullJobs } from "@/lib/job-feed/paywall";
import { listSavedJobs } from "@/lib/job-feed/records";
import { log } from "@/lib/log";
import { withApiLocale } from "@/lib/api/localize";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withApiLocale(async function GET(): Promise<Response> {
  try {
    const user = await getCurrentUser();
    if (!user) return fail("unauthorized", "Sign in to see your saved jobs.", 401, NO_STORE);
    const jobs = await listSavedJobs(await getDb(), user.id);
    // Kept from a Pro month: an account back on Free keeps the jobs, not their links.
    const response: Omit<SavedJobsResponse, "ok"> = {
      jobs: seesFullJobs(user) ? jobs : lockJobs(jobs),
    };
    return ok(response, { headers: NO_STORE });
  } catch (error) {
    log.error("jobs.saved_list_failed", error);
    return fail("server_error", "Couldn't load your saved jobs. Please try again.", 500, NO_STORE);
  }
});
