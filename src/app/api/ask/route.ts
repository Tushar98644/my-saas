import { isPaidPlan } from "@/config/plans";
import { AIError } from "@/lib/ai/types";
import { checkAiBudget, spendAiTokens } from "@/lib/ai-budget";
import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { askOtto } from "@/lib/ask/answer";
import { gatherAskContext } from "@/lib/ask/context";
import { AskRequestSchema, type AskResponse } from "@/lib/ask/types";
import { refundAskUnit, takeAskUnit } from "@/lib/ask/usage";
import { rejectCrossSite, rejectNonJson } from "@/lib/auth/route-guards";
import { getCurrentUser } from "@/lib/auth/session";
import { aiEnabled } from "@/lib/env";
import { readJson } from "@/lib/http";
import { uiLocaleOf } from "@/lib/i18n/request";
import { log } from "@/lib/log";
import { rateLimit, retryAfterHeader } from "@/lib/rate-limit";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

const PER_MINUTE = 6;

// Ask Otto: one question about the signed-in account's own jobs, resumes and applications.
// Order: sign-in, burst limit, validation, AI on, AI budget, the question's unit, then the call; a failed call gives the unit back.
export const POST = withApiLocale(async function POST(req: Request): Promise<Response> {
  const blocked = rejectCrossSite(req) ?? rejectNonJson(req);
  if (blocked) return blocked;
  try {
    const user = await getCurrentUser();
    if (!user) return fail("unauthorized", "Sign in to ask Otto.", 401, NO_STORE);
    const limit = await rateLimit(`ask:user:${user.id}`, PER_MINUTE, 60_000);
    if (!limit.allowed) {
      return fail("rate_limited", "Too many at once. Try again in a minute.", 429, {
        ...NO_STORE,
        ...retryAfterHeader(limit.retryAfterMs),
      });
    }
    const body = await readJson(req, AskRequestSchema);
    if (!body.ok) {
      log.info("ask.bad_request", { reason: body.message });
      return fail("bad_request", "That request isn't valid.", 400, NO_STORE);
    }
    if (!aiEnabled()) {
      return fail(
        "ai_unavailable",
        "Otto couldn't finish that right now. Try again in a minute.",
        502,
        NO_STORE,
      );
    }
    const now = Date.now();
    if (isPaidPlan(user.plan) && !(await checkAiBudget(user, now)).allowed) {
      return fail(
        "limit_reached",
        "You've used this month's AI allowance.",
        429,
        NO_STORE,
        "ai_budget",
      );
    }
    const unit = await takeAskUnit(user, now);
    if (!unit.allowed) {
      return fail("limit_reached", "You've used all your questions for Otto.", 429, NO_STORE);
    }
    try {
      const context = await gatherAskContext(user, now);
      const answer = await spendAiTokens(user, now, () =>
        askOtto(context, body.data.question, uiLocaleOf(req)),
      );
      const result: Omit<AskResponse, "ok"> = { ...answer, usage: unit.usage };
      return ok(result, { headers: NO_STORE });
    } catch (error) {
      await refundAskUnit(user, now).catch((refundError: unknown) =>
        log.error("ask.refund_failed", refundError),
      );
      if (error instanceof AIError && error.code === "refused") {
        return fail(
          "ai_refused",
          "Otto can't answer that one. Try asking another way.",
          422,
          NO_STORE,
        );
      }
      throw error;
    }
  } catch (error) {
    log.error("ask.failed", error);
    return fail(
      "ai_unavailable",
      "Otto couldn't finish that right now. Try again in a minute.",
      502,
      NO_STORE,
    );
  }
});
