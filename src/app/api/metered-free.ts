import {
  FEATURE_LABELS,
  nextPlan,
  PLANS,
  planIncludes,
  planLimits,
  type Feature,
  type UsagePeriod,
} from "@/config/plans";
import { budgetReachedText } from "@/features/billing/lib/usage/ai-budget-copy";
import { fail } from "@/lib/api/respond";
import type { CreditNote } from "@/lib/api/types";
import type { SessionUser } from "@/features/auth/lib/types";
import { upgradeHeadline } from "@/features/billing/lib/upgrade-headline";
import { log } from "@/lib/log";
import { retryAfterHeader } from "@/lib/limits/rate-limit";
import { metered } from "@/lib/ai/token-meter";
import {
  settleCall,
  takeCall,
  undoCall,
  type Payer,
  type RefusedUnit,
  type TakenUnit,
} from "@/features/billing/lib/usage/call";
import { perPeriod, resetSentence, thisPeriod } from "@/features/billing/lib/usage/usage-copy";

const COMES_WITH_PRO: Record<Feature, string> = {
  fix: "More line fixes and summaries come with Pro.",
  tailor: "Tailoring comes with Pro.",
  letter: "Cover letters and answers come with Pro.",
  import: "AI reading of uploads comes with Pro.",
  draft: "Build with Otto comes with Pro.",
};

export function upgradeRequired(user: SessionUser | null, feature: Feature): Response {
  log.info(`${feature}.upgrade_required`, { plan: user?.plan ?? "signed_out" });
  return fail("upgrade_required", `${COMES_WITH_PRO[feature]} ${upgradeHeadline()}.`, 402);
}

export function requirePlanFeature(user: SessionUser | null, feature: Feature): Response | null {
  return user && planIncludes(user.plan, feature) ? null : upgradeRequired(user, feature);
}

// A unit of the plan or credit for one call, or the answer when the account can't pay.
export async function takeAccountUnit(
  payer: Payer,
  feature: Feature,
): Promise<TakenUnit | Response> {
  const missing = requirePlanFeature(payer.user, feature);
  if (missing) return missing;
  const { unit } = await takeCall(payer, feature);
  if (!unit) throw new Error(`${feature}: a call without a key found another run`);
  return unit.allowed ? unit : refusedUnit(payer, feature, unit);
}

// Does the work a taken unit pays for, then closes the call in one statement: what the AI used is added, and the unit
// goes back when no AI answer came.
export async function runPaid<T extends { usedAI: boolean }>(
  payer: Payer,
  feature: Feature,
  unit: TakenUnit,
  work: () => Promise<T>,
): Promise<T> {
  const spent = { tokens: 0 };
  let answered = false;
  try {
    const done = await metered(work, async (tokens) => void (spent.tokens = tokens));
    answered = done.usedAI;
    return done;
  } finally {
    await keep(payer, feature, spent, () =>
      answered ? settleCall(payer, feature, spent) : undoCall(payer, feature, { ...spent, unit }),
    );
  }
}

// Bookkeeping after the answer is ready must never cost the person that answer.
export async function keep(
  { user: { id: userId } }: Payer,
  feature: Feature,
  { tokens }: { tokens: number },
  write: () => Promise<unknown>,
): Promise<boolean> {
  try {
    await write();
    return true;
  } catch (error) {
    log.error(`${feature}.bookkeeping_failed`, error, { userId });
    if (tokens > 0) log.error("ai_budget.record_failed", error, { userId, tokens });
    return false;
  }
}

// Its own name, so no other answer's credit field reads as a spend.
export function creditField(credit: CreditNote | null | undefined): { creditSpent?: CreditNote } {
  return credit ? { creditSpent: credit } : {};
}

export function refusedUnit(
  { user, now }: Payer,
  feature: Feature,
  { budget, period, usage }: RefusedUnit,
): Response {
  if (budget) return budgetReached(user, period, now);
  return limitReached(user, feature, period, now, usage[feature].limit);
}

function budgetReached(user: SessionUser, period: UsagePeriod, now: number): Response {
  log.warn("ai_budget.reached", { plan: user.plan, period: period.kind });
  return fail(
    "limit_reached",
    budgetReachedText(period, "UTC"),
    429,
    retryAfterHeader(Math.max(0, period.resetsAt - now)),
    "ai_budget",
  );
}

function limitReached(
  user: SessionUser,
  feature: Feature,
  period: UsagePeriod,
  now: number,
  limit = planLimits(user.plan, period.kind)[feature],
): Response {
  if (!planIncludes(user.plan, feature)) return upgradeRequired(user, feature);
  log.info(`${feature}.limit_reached`, { plan: user.plan, period: period.kind });
  return fail(
    "limit_reached",
    limitMessage(user, feature, period, limit),
    429,
    retryAfterHeader(Math.max(0, period.resetsAt - now)),
  );
}

// The limit passed in includes invite extras, so the message counts what the person really had.
export function limitMessage(
  user: SessionUser,
  feature: Feature,
  period: UsagePeriod,
  limit = planLimits(user.plan, period.kind)[feature],
): string {
  const used = `You've used ${thisPeriod(period)}'s ${limit} ${FEATURE_LABELS[feature]}.`;
  if (period.kind === "trial") {
    const monthly = planLimits(user.plan, "month")[feature];
    return `${used} ${PLANS[user.plan].name} has ${monthly} ${perPeriod("month")}. ${resetSentence(period, "UTC")}`;
  }
  const next = nextPlan(user.plan);
  const more = next
    ? ` ${PLANS[next].name} has ${planLimits(next, "month")[feature]} ${perPeriod("month")}.`
    : ` ${resetSentence(period, "UTC")}`;
  return `${used}${more}`;
}
