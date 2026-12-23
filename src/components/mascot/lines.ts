import {
  type Feature,
  type PaidPlanId,
  type PlanId,
  PLANS,
  type ProTool,
  RESUME_LIMITS,
  SAVED_JOB_LIMITS,
  TRACKER_LIMITS,
  type Usage,
  type UsagePeriod,
} from "@/config/plans";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { planFullCopy, type KeptTool } from "@/features/billing/lib/usage/plan-limits-copy";
import { usageCopy } from "@/features/billing/lib/usage/usage-copy";

function whole(n: number) {
  return Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
}

export type OttoWords = {
  otto: Messages["otto"];
  signIn: Messages["signIn"];
  usage: Messages["app"]["usage"];
};

// The lines about sign-in, limits, plans and errors in the reader's language; English reads as it always has.
export function ottoLines({ otto, signIn, usage }: OttoWords, format: Format) {
  const periods = usageCopy(usage, format);
  const number = (n: number) => format.number(n);
  const full = planFullCopy(otto.full, format);
  const toolLine = (tool: ProTool): string => {
    if (tool !== "resumes" && tool !== "tracker" && tool !== "saved") return otto.tool[tool];
    const [words, limits] = {
      resumes: [otto.resumes, RESUME_LIMITS] as const,
      tracker: [otto.applications, TRACKER_LIMITS] as const,
      saved: [otto.savedJobs, SAVED_JOB_LIMITS] as const,
    }[tool];
    return fmt(otto.tool[tool], {
      free: format.plural(words, limits.free),
      pro: PLANS.pro.name,
      proCount: number(limits.pro),
    });
  };
  return {
    signIn: {
      reason: (feature: Feature) =>
        fmt(signIn.gate.reasons[feature], { limit: PLANS.free.limits[feature] }),
      done: signIn.gate.backIn,
    },
    limit: {
      reached: (
        feature: Feature,
        limit: number = PLANS.pro.limits[feature],
        period?: UsagePeriod | null,
      ) =>
        whole(limit) === 0
          ? otto.comesWithPro[feature]
          : fmt(otto.reached, {
              limit: whole(limit),
              label: otto.labels[feature],
              reset: periods.resetSentence(period),
            }),
      freeUsed: (feature: Feature, limit: number = PLANS.free.limits[feature]) =>
        fmt(otto.freeUsed, {
          limit: number(limit),
          label: otto.labels[feature],
          pro: PLANS.pro.name,
          proLimit: number(PLANS.pro.limits[feature]),
        }),
      none: (feature: Feature) => otto.comesWithPro[feature],
      tool: toolLine,
      full: (tool: KeptTool, plan: PaidPlanId, held?: number, offerNext = true) =>
        full(tool, plan, held, offerNext),
      near: (feature: Feature, used: number, limit: number, period?: UsagePeriod | null) =>
        fmt(otto.near, {
          used: whole(used),
          limit: whole(limit),
          label: otto.labels[feature],
          reset: periods.resetSentence(period),
        }),
    },
    // budgetReachedText (src/features/billing/lib/usage/ai-budget-copy.ts) in this language.
    budget: (period: UsagePeriod | null | undefined, timeZone?: string) => {
      const day = period
        ? format.date(period.resetsAt, { month: "short", day: "numeric", timeZone })
        : null;
      return `${otto.budget.month} ${day ? fmt(otto.budget.resetsOn, { day }) : otto.budget.resetsWhenRenews}`;
    },
    errors: otto.errors,
    signedOut: otto.signedOut,
    // Cover letters left; its own line so the writing dialogs don't pull in the screener.
    writing: (
      plan: PlanId | null | undefined,
      left: Usage | null | undefined,
      period?: UsagePeriod | null,
    ): string | null => {
      if (!plan) return otto.comesWithPro.letter;
      if (!left) return null;
      if (left.limit === 0) return otto.comesWithPro.letter;
      const remaining = Math.max(0, left.limit - left.used);
      const values = { period: usage.thisPeriod };
      if (remaining === 0)
        return fmt(otto.writing.none, { ...values, reset: periods.resetSentence(period) });
      return fmt(otto.writing.left, { ...values, left: remaining, limit: left.limit });
    },
    upgradeDone: (plan: string) => fmt(otto.upgrade.done, { plan }),
  };
}

export type OttoLines = ReturnType<typeof ottoLines>;
