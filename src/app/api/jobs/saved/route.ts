import { userRoute } from "@/features/auth/lib/user-route";
import { getDb } from "@/db/client";
import { NO_STORE, ok } from "@/lib/api/respond";
import type { SavedJobsResponse } from "@/lib/api/types";
import { lockJobs, seesFullJobs } from "@/features/jobs/lib/match/paywall";
import { listSavedJobs } from "@/features/jobs/lib/read/records";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = userRoute(
  {
    signIn: "Sign in to see your saved jobs.",
    name: "jobs.saved_list",
    failed: "Couldn't load your saved jobs. Please try again.",
  },
  async (user) => {
    const jobs = await listSavedJobs(await getDb(), user.id);
    // Kept from a Pro month: an account back on Free keeps the jobs, not their links.
    const response: Omit<SavedJobsResponse, "ok"> = {
      jobs: seesFullJobs(user) ? jobs : lockJobs(jobs),
    };
    return ok(response, { headers: NO_STORE });
  },
);
