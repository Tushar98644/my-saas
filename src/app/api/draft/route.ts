import { draftResume } from "@/lib/ai/draft";
import { fail, ok } from "@/lib/api/respond";
import { DraftRequestSchema, type DraftResponse } from "@/lib/api/types";
import { rejectCrossSite, rejectNonJson } from "@/features/auth/lib/route-guards";
import { getCurrentUser } from "@/features/auth/lib/session";
import { readJson } from "@/lib/http";
import { log } from "@/lib/log";
import { creditField } from "@/features/billing/lib/usage/usage-credit";
import { takeAccountUnit, upgradeRequired } from "../metered-free";
import { withApiLocale } from "@/lib/api/localize";

export const runtime = "nodejs";
export const maxDuration = 60;

export const POST = withApiLocale(async function POST(req: Request): Promise<Response> {
  try {
    const rejected = rejectCrossSite(req) ?? rejectNonJson(req);
    if (rejected) return rejected;
    const body = await readJson(req, DraftRequestSchema);
    if (!body.ok) return fail("bad_request", body.message, 400);

    const user = await getCurrentUser();
    const startedAt = Date.now();
    const unit = user
      ? await takeAccountUnit(user, "draft", startedAt)
      : upgradeRequired(null, "draft");
    if (unit instanceof Response) return unit;

    let drafted: Awaited<ReturnType<typeof draftResume>>;
    try {
      drafted = await unit.spend(() => draftResume(body.data, startedAt));
    } catch (error) {
      await unit.giveBack();
      throw error;
    }
    const { resume, usedAI } = drafted;
    if (!usedAI) await unit.giveBack();
    log.info("draft.completed", {
      jobs: body.data.jobs.length,
      notes: body.data.jobs.reduce((sum, job) => sum + job.notes.length, 0),
      usedAI,
      durationMs: Date.now() - startedAt,
    });
    const response: Omit<DraftResponse, "ok"> = { resume, usedAI };
    return ok({ ...response, ...creditField(usedAI ? unit.credit : null) });
  } catch (error) {
    log.error("draft.failed", error);
    return fail("server_error", "Otto couldn't write the draft. Please try again.", 500);
  }
});
