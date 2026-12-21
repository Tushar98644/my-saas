import {
  FEATURE_LABELS,
  nextPlan,
  PLANS,
  planIncludes,
  planLimits,
  type Feature,
  type UsagePeriod,
} from "@/config/plans";
import { checkAiBudget, spendAiTokens } from "@/features/billing/lib/usage/ai-budget";
import { budgetReachedText } from "@/features/billing/lib/usage/ai-budget-copy";
import { fail } from "@/lib/api/respond";
import type { CreditNote } from "@/lib/api/types";
import type { SessionUser } from "@/features/auth/lib/types";
import { upgradeHeadline } from "@/features/billing/lib/upgrade-headline";
import { log } from "@/lib/log";
import { retryAfterHeader } from "@/lib/limits/rate-limit";
import { takeUnitOrCredit } from "@/features/billing/lib/usage/usage-credit";
import { perPeriod, resetSentence, thisPeriod } from "@/features/billing/lib/usage/usage-copy";

export type AccountUnit = {
  giveBack: () => Promise<void>;
  spend: <T>(work: () => Promise<T>) => Promise<T>;
  // Set when credit paid, for the answer to say so.
  credit: CreditNote | null;
};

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

export async function takeAccountUnit(
  user: SessionUser,
  feature: Feature,
  now = Date.now(),
): Promise<AccountUnit | Response> {
  const missing = requirePlanFeature(user, feature);
  if (missing) return missing;
  const budget = await checkAiBudget(user, now);
  const taken = await takeUnitOrCredit(user, feature, now, { budgetAllowed: budget.allowed });
  if (!taken.allowed) {
    if (taken.budget) return budgetReached(user, taken.period, now);
    return limitReached(user, feature, taken.period, now, taken.usage?.[feature].limit);
  }
  return {
    giveBack: taken.giveBack,
    spend: (work) => spendAiTokens(user, now, work),
    credit: taken.credit,
  };
}

export function budgetReached(user: SessionUser, period: UsagePeriod, now: number): Response {
  log.warn("ai_budget.reached", { plan: user.plan, period: period.kind });
  return fail(
    "limit_reached",
    budgetReachedText(period, "UTC"),
    429,
    retryAfterHeader(Math.max(0, period.resetsAt - now)),
    "ai_budget",
  );
}

export function limitReached(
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
