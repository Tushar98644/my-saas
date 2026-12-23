import type { z } from "zod";
import { MAX_TAILORED_COPIES, planIncludes, type Feature } from "@/config/plans";
import type { RowsOf } from "@/db/together";
import type { Locale } from "@/i18n/config";
import { AIError, type AIErrorCode } from "@/lib/ai/types";
import { metered } from "@/lib/ai/token-meter";
import { trackMeteredCall } from "@/lib/analytics/ai";
import { fail, ok } from "@/lib/api/respond";
import type { ApiErrorCode } from "@/lib/api/types";
import { rejectNonJson } from "@/features/auth/lib/route-guards";
import { freeAiLimits, freeAiUsedUp } from "@/features/auth/lib/free-totals";
import { signedIn, type AccountLimit, type SignedIn } from "@/features/auth/lib/session";
import type { SessionUser } from "@/features/auth/lib/types";
import {
  settleCall,
  undoCall,
  type Payer,
  type TakenUnit,
} from "@/features/billing/lib/usage/call";
import { countReads, payerOf, type CountReads } from "@/features/billing/lib/usage/meter-rows";
import {
  claimRun,
  isResume,
  readRequestId,
  requestKey,
} from "@/features/billing/lib/usage/metered-results";
import { getUsage, usageStateOf } from "@/features/billing/lib/usage/usage";
import { aiEnabled } from "@/lib/env";
import { readJson } from "@/lib/http";
import { uiLocaleOf } from "@/i18n/request";
import { log } from "@/lib/log";
import { retryAfterHeader, waitLong } from "@/lib/limits/rate-limit";
import { DAY_MS, MINUTE_MS } from "@/lib/time";
import { creditField, keep, refusedUnit, requirePlanFeature } from "../metered-free";
import { copiesFull, copyReads } from "../resumes/backups";

// Order matters: sign-in, plan, burst limit, validation, nothing to do, stored result, AI budget, allowance or credit, then the call.

export type MeteredCopy = {
  signIn: string;
  invalid: string;
  refused: string;
  tooLong: string;
};

export type FollowUp<I, R> = {
  subject: (input: I) => string;
  isFollowUp: (input: I) => boolean;
  opensPass: (result: R) => boolean;
};

// What a run knows about the request beyond its body: the language the app is shown in, left out for English.
export type RunContext = { ui?: Locale };

export type MeteredRoute<S extends z.ZodType, R> = {
  feature: Feature;
  schema: S;
  copy: MeteredCopy;
  run: (input: z.output<S>, user: SessionUser, context: RunContext) => Promise<R>;
  // The answer for input with nothing to work on, given without a call or a unit.
  nothingToDo?: (input: z.output<S>) => R | null;
  // Its result becomes a tailored copy: with no place left for one, nothing is started and nothing is used up.
  makesCopy?: boolean;
  // Calls that ride on the unit an earlier call on the same subject took, like answers to Otto's questions.
  followUp?: FollowUp<z.output<S>, R>;
};

const CALLS_PER_MINUTE: Record<Feature, number> = {
  fix: 15,
  tailor: 5,
  letter: 5,
  answer: 5,
  import: 5,
  draft: 5,
};

const UNBILLED_FAILURES: ReadonlySet<AIErrorCode> = new Set<AIErrorCode>([
  "too_long",
  "rate_limited",
]);
// Failures may still be billed; refunding all would let crafted input run free calls.
const BILLED_REFUNDS_PER_DAY = 3;

const AI_UNAVAILABLE = "Otto couldn't finish that right now. Try again in a minute.";
const NOT_COUNTED = " It won't count against your allowance.";
const STILL_RUNNING = "Otto is still working on this. Try again in a minute.";
const NOTHING_TO_RESUME = "There's nothing to pick up for this one. Start it again.";

const AI_FAILURES: Record<
  AIErrorCode,
  { code: ApiErrorCode; status: number; message: (copy: MeteredCopy, refunded: boolean) => string }
> = {
  refused: { code: "ai_refused", status: 422, message: (copy) => copy.refused },
  too_long: { code: "bad_request", status: 400, message: (copy) => copy.tooLong },
  rate_limited: { code: "ai_unavailable", status: 502, message: unavailableMessage },
  unavailable: { code: "ai_unavailable", status: 502, message: unavailableMessage },
  invalid_output: { code: "ai_unavailable", status: 502, message: unavailableMessage },
};

function unavailableMessage(_copy: MeteredCopy, refunded: boolean): string {
  return refunded ? AI_UNAVAILABLE + NOT_COUNTED : AI_UNAVAILABLE;
}

export const meteredLimit = (feature: Feature): AccountLimit => ({
  key: `${feature}:user:`,
  max: CALLS_PER_MINUTE[feature],
  windowMs: MINUTE_MS,
});

// account: the session's by default; Otto for Chrome's token routes pass the token's, its meteredLimit counted.
export async function runMetered<S extends z.ZodType, R>(
  req: Request,
  route: MeteredRoute<S, R>,
  account?: SignedIn<CountReads>,
): Promise<Response> {
  const { feature, copy, followUp } = route;
  const notJson = rejectNonJson(req);
  if (notJson) return notJson;
  try {
    const asking =
      account ??
      (await signedIn({
        reads: (id, now) => ({ ...countReads(id, now), ...(route.makesCopy && copyReads(id)) }),
        limits: async () => [meteredLimit(feature), ...freeAiLimits()],
        counted: (plan) => planIncludes(plan, feature),
      }));
    if (!asking) return fail("unauthorized", copy.signIn, 401);
    const { user, refused } = asking;
    const missing = requirePlanFeature(user, feature);
    if (missing) return missing;
    if (refused) {
      const { retryAfterMs } = refused.result;
      log.warn(`${feature}.burst_limited`, { plan: user.plan });
      const wait = waitLong(retryAfterMs);
      return fail(
        "rate_limited",
        refused.shared ? freeAiUsedUp(wait) : `That's a lot at once. Try again in ${wait}.`,
        429,
        retryAfterHeader(retryAfterMs),
      );
    }

    const body = await readJson(req, route.schema);
    if (!body.ok) {
      log.info(`${feature}.bad_request`, { reason: body.message });
      return fail("bad_request", copy.invalid, 400);
    }

    const payer = payerOf(asking);
    const usage = () => usageStateOf(user, payer.now, payer.counts).usage;
    const empty = route.nothingToDo?.(body.data) ?? null;
    if (empty !== null) {
      log.info(`${feature}.nothing_to_do`, { plan: user.plan });
      return ok({ result: empty, usage: usage(), demo: !aiEnabled() });
    }

    const requestId = readRequestId(req);
    const runKey = requestId ? requestKey(feature, requestId, body.data) : null;
    const subject = followUp?.subject(body.data);
    const [copies] = (asking.rows as Partial<RowsOf<ReturnType<typeof copyReads>>>).copies ?? [];
    const full = copies !== undefined && copies.count >= MAX_TAILORED_COPIES;
    const claim = await claimRun(payer, feature, {
      key: runKey,
      // With no place left it only looks for a result already paid for.
      resume: full || isResume(req),
      pass: followUp?.isFollowUp(body.data) ? subject : undefined,
    });
    if (claim.kind === "done") {
      log.info(`${feature}.result_replayed`, { plan: user.plan });
      const now = claim.waited ? await getUsage(user, payer.now) : usage();
      return ok({ result: claim.result, usage: now, demo: claim.demo });
    }
    if (claim.kind === "busy") {
      log.info(`${feature}.still_running`, { plan: user.plan });
      return fail("rate_limited", STILL_RUNNING, 429, retryAfterHeader(MINUTE_MS));
    }
    if (claim.kind === "missing" && full) {
      log.info(`${feature}.copies_full`, { plan: user.plan });
      return copiesFull();
    }
    if (claim.kind === "missing") {
      log.info(`${feature}.nothing_to_resume`, { plan: user.plan });
      return fail("not_found", NOTHING_TO_RESUME, 404);
    }
    const { unit } = claim;
    if (!unit.allowed) return refusedUnit(payer, feature, unit);
    if (unit.source === "pass") log.info(`${feature}.follow_up`, { plan: user.plan });
    if (unit.credit) log.info(`${feature}.paid_with_credit`, { cents: unit.credit.cents });

    const call = {
      userId: user.id,
      path: new URL(req.url).pathname,
      feature,
      startedAt: Date.now(),
    };
    const spent = { tokens: 0 };
    try {
      const ui = uiLocaleOf(req);
      const context: RunContext = ui === "en" ? {} : { ui };
      const result = await metered(
        () => route.run(body.data, user, context),
        async (tokens) => void (spent.tokens = tokens),
      );
      trackMeteredCall(call);
      const demo = !aiEnabled();
      const opens = unit.source !== "pass" && followUp?.opensPass(result);
      const kept = await keep(payer, feature, spent, () =>
        settleCall(payer, feature, {
          ...spent,
          run: runKey === null ? undefined : { key: runKey, result, demo },
          opensPass: opens ? subject : undefined,
        }),
      );
      if (!kept && runKey) {
        const none = { tokens: 0 };
        await keep(payer, feature, none, () => undoCall(payer, feature, { ...none, runKey }));
      }
      return ok({ result, usage: unit.usage, demo, ...creditField(unit.credit) });
    } catch (error) {
      trackMeteredCall(call, error);
      const failed = { ...spent, runKey: runKey ?? undefined, unit, pass: subject };
      const refunded = await refund(payer, feature, error, failed);
      if (!(error instanceof AIError)) throw error;
      log.warn(`${feature}.ai_failed`, { code: error.code, refunded });
      const failure = AI_FAILURES[error.code];
      return fail(failure.code, failure.message(copy, refunded), failure.status);
    }
  } catch (error) {
    log.error(`${feature}.failed`, error);
    return fail("server_error", "Something went wrong. Please try again.", 500);
  }
}

type FailedCall = { tokens: number; runKey?: string; unit: TakenUnit; pass?: string };

// Credit paid for an answer that never came always comes back; allowance units keep the daily cap.
async function refund(
  payer: Payer,
  feature: Feature,
  cause: unknown,
  failed: FailedCall,
): Promise<boolean> {
  const { user } = payer;
  const unbilled = cause instanceof AIError && UNBILLED_FAILURES.has(cause.code);
  const key = `refund:${feature}:user:${user.id}`;
  const cap = unbilled ? undefined : { key, max: BILLED_REFUNDS_PER_DAY, windowMs: DAY_MS };
  try {
    const refunded = await undoCall(payer, feature, { ...failed, cap });
    if (!refunded) log.warn(`${feature}.refund_capped`, { plan: user.plan });
    return refunded;
  } catch (error) {
    log.error("usage.refund_failed", error, { feature, userId: user.id });
    return false;
  }
}
