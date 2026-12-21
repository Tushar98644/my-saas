import { userRoute } from "@/features/auth/lib/user-route";
import { z } from "zod";
import { getDb } from "@/db/client";
import { trackJobSaved } from "@/lib/analytics/retention";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { saveJob, savedCount, unsaveJob } from "@/features/jobs/lib/feed/records";
import { SAVED_JOBS_LIMIT, type SavedJobResponse } from "@/features/jobs/lib/feed/types";
import { requireProTool } from "../../../pro-tools";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SIGN_IN = "Sign in to save jobs.";
const JobIdSchema = z.uuid();

type Context = { params: Promise<{ id: string }> };

async function jobId(context: Context): Promise<string | null> {
  const parsed = JobIdSchema.safeParse((await context.params).id);
  return parsed.success ? parsed.data : null;
}

export const PUT = userRoute(
  {
    signIn: SIGN_IN,
    name: "jobs.save",
    failed: "Couldn't save that job. Please try again.",
    bodyless: true,
  },
  async (user, _req: Request, context: Context) => {
    const locked = requireProTool(user, "jobs");
    if (locked) return locked;
    const id = await jobId(context);
    if (!id) return fail("not_found", "That job isn't here any more.", 404, NO_STORE);
    const db = await getDb();
    const result = await saveJob(db, user.id, id);
    if (result === "no_user") return fail("unauthorized", SIGN_IN, 401, NO_STORE);
    if (result === "not_found")
      return fail("not_found", "That job isn't here any more.", 404, NO_STORE);
    if (result === "limit_reached") {
      return fail(
        "bad_request",
        `You can save up to ${SAVED_JOBS_LIMIT} jobs. Remove some to save more.`,
        400,
        NO_STORE,
      );
    }
    if (result === "saved") trackJobSaved(user.id, "jobs");
    const response: Omit<SavedJobResponse, "ok"> = {
      saved: true,
      savedCount: await savedCount(db, user.id),
    };
    return ok(response, { headers: NO_STORE });
  },
);

export const DELETE = userRoute(
  { signIn: SIGN_IN, name: "jobs.unsave", failed: "Couldn't remove that job. Please try again." },
  async (user, _req: Request, context: Context) => {
    const id = await jobId(context);
    const db = await getDb();
    if (id) await unsaveJob(db, user.id, id);
    const response: Omit<SavedJobResponse, "ok"> = {
      saved: false,
      savedCount: await savedCount(db, user.id),
    };
    return ok(response, { headers: NO_STORE });
  },
);
