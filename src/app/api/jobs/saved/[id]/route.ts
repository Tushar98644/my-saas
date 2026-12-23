import { hasProTools, isPaidPlan, SAVED_JOB_LIMITS } from "@/config/plans";
import { accountRoute, userRoute } from "@/features/auth/lib/user-route";
import { dailyJobs, tooManyJobs } from "@/features/jobs/lib/match/daily-jobs";
import { z } from "zod";
import { getDb } from "@/db/client";
import { trackJobSaved } from "@/lib/analytics/retention";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { saveJob, unsaveJob } from "@/features/jobs/lib/read/records";
import type { SavedJobResponse } from "@/features/jobs/lib/types";
import { proToolRequired } from "../../../pro-tools";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SIGN_IN = "Sign in to save jobs.";
const JobIdSchema = z.uuid();

type Context = { params: Promise<{ id: string }> };

async function jobId(context: Context): Promise<string | null> {
  const parsed = JobIdSchema.safeParse((await context.params).id);
  return parsed.success ? parsed.data : null;
}

// On Pro the saved list hands over the links of its jobs, so a save takes one of the day's. Free gets no links, so its
// saves take none.
export const PUT = accountRoute(
  {
    signIn: SIGN_IN,
    name: "jobs.save",
    failed: "Couldn't save that job. Please try again.",
    bodyless: true,
    counted: hasProTools,
    limit: () => dailyJobs("links"),
    tooMany: tooManyJobs,
  },
  async ({ user }, _req: Request, context: Context) => {
    const id = await jobId(context);
    if (!id) return fail("not_found", "That job isn't here any more.", 404, NO_STORE);
    const db = await getDb();
    const max = SAVED_JOB_LIMITS[user.plan];
    const { status: result, savedCount } = await saveJob(db, user.id, id, max);
    if (result === "no_user") return fail("unauthorized", SIGN_IN, 401, NO_STORE);
    if (result === "not_found")
      return fail("not_found", "That job isn't here any more.", 404, NO_STORE);
    if (result === "limit_reached") {
      if (!isPaidPlan(user.plan)) return proToolRequired(user, "saved");
      return fail(
        "bad_request",
        `You can save up to ${max} jobs. Remove some to save more.`,
        400,
        NO_STORE,
      );
    }
    if (result === "saved") trackJobSaved(user.id, "jobs");
    const response: Omit<SavedJobResponse, "ok"> = { saved: true, savedCount };
    return ok(response, { headers: NO_STORE });
  },
);

export const DELETE = userRoute(
  { signIn: SIGN_IN, name: "jobs.unsave", failed: "Couldn't remove that job. Please try again." },
  async (user, _req: Request, context: Context) => {
    const id = await jobId(context);
    const response: Omit<SavedJobResponse, "ok"> = {
      saved: false,
      savedCount: await unsaveJob(await getDb(), user.id, id),
    };
    return ok(response, { headers: NO_STORE });
  },
);
