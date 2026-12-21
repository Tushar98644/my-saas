import { draftResume } from "@/lib/ai/draft";
import { fail, ok } from "@/lib/api/respond";
import { DraftRequestSchema, type DraftResponse } from "@/lib/api/types";
import { rejectCrossSite, rejectNonJson } from "@/features/auth/lib/route-guards";
import { signedIn } from "@/features/auth/lib/session";
import { readJson } from "@/lib/http";
import { log } from "@/lib/log";
import { countReads, payerOf } from "@/features/billing/lib/usage/meter-rows";
import { creditField, runPaid, takeAccountUnit, upgradeRequired } from "../metered-free";
import { withApiLocale } from "@/lib/api/localize";

export const runtime = "nodejs";
export const maxDuration = 60;

export const POST = withApiLocale(async function POST(req: Request): Promise<Response> {
  try {
    const rejected = rejectCrossSite(req) ?? rejectNonJson(req);
    if (rejected) return rejected;
    const body = await readJson(req, DraftRequestSchema);
    if (!body.ok) return fail("bad_request", body.message, 400);

    const account = await signedIn({ reads: countReads });
    const startedAt = Date.now();
    if (!account) return upgradeRequired(null, "draft");
    const payer = payerOf(account);
    const unit = await takeAccountUnit(payer, "draft");
    if (unit instanceof Response) return unit;

    const { resume, usedAI } = await runPaid(payer, "draft", unit, () =>
      draftResume(body.data, startedAt),
    );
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
