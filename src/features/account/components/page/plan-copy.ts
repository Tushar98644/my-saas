import type { Me } from "@/features/account/components/use-me";
import {
  DEFAULT_INTERVAL,
  isPaidPlan,
  PLANS,
  type BillingInterval,
  type PaidPlanId,
} from "@/config/plans";
import { planPriceIn, usdIn } from "@/features/account/components/upgrade/local-prices";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { threeMonthSavingsUsd } from "@/features/billing/lib/prices";

export type PlanWords = Messages["account"]["plan"];

export type PlanView =
  | { kind: "free" }
  | { kind: "held" }
  | {
      kind: "paid";
      plan: PaidPlanId;
      interval: BillingInterval;
      renewsAt: number | null;
      endsAt: number | null;
      ending: boolean;
    };

type PillTone = "pass" | "warn" | "fail" | "neutral";
export type Pill = { label: string; tone: PillTone };
export type PriceParts = { amount: string; per: string | null; note: string | null };

export function planView(me: Me): PlanView | null {
  const user = me.user;
  if (!user) return null;
  if (me.billing.paymentIssue === true) return { kind: "held" };
  if (!isPaidPlan(user.plan)) return { kind: "free" };
  const ending = me.billing.cancelScheduled === true;
  const interval = user.planInterval ?? DEFAULT_INTERVAL;
  const endsAt = user.planPeriodEndsAt ?? null;
  return {
    kind: "paid",
    plan: user.plan,
    interval,
    renewsAt: ending ? null : (user.planRenewsAt ?? endsAt),
    endsAt,
    ending,
  };
}

export function planName(view: PlanView): string {
  return view.kind === "paid" ? PLANS[view.plan].name : PLANS.free.name;
}

const SHORT_DAY = { month: "short", day: "numeric" } as const;

export function shortDay(format: Format, at: number): string {
  return format.date(at, SHORT_DAY);
}

export function planPill(words: PlanWords, format: Format, view: PlanView): Pill {
  const pills = words.pills;
  switch (view.kind) {
    case "free":
      return { label: pills.current, tone: "neutral" };
    case "held":
      return { label: pills.failed, tone: "fail" };
    case "paid":
      if (!view.ending) return { label: pills.active, tone: "pass" };
      return {
        label: view.endsAt
          ? fmt(pills.ends, { day: shortDay(format, view.endsAt) })
          : pills.setToEnd,
        tone: "warn",
      };
  }
}

export function priceParts(words: PlanWords, format: Format, view: PlanView): PriceParts | null {
  switch (view.kind) {
    case "free":
    case "held":
      return null;
    case "paid": {
      const day = view.ending ? view.endsAt : view.renewsAt;
      const note = day
        ? fmt(view.ending ? words.until : words.renews, { day: shortDay(format, day) })
        : null;
      return {
        amount: planPriceIn(format, view.plan, view.interval),
        per: words.per[view.interval],
        note,
      };
    }
  }
}

export function nextStep(words: PlanWords, format: Format, view: PlanView): string {
  switch (view.kind) {
    case "free":
      return fmt(words.free, {
        fixes: PLANS.free.limits.fix,
        tailors: PLANS.free.limits.tailor,
      });
    case "held":
      return fmt(words.held, { title: words.heldTitle, detail: words.heldDetail });
    case "paid": {
      if (view.ending) {
        return view.endsAt
          ? fmt(words.endsOn, { day: shortDay(format, view.endsAt) })
          : words.setToEnd;
      }
      const price = planPriceIn(format, view.plan, view.interval);
      return view.renewsAt
        ? fmt(words.renewsOn[view.interval], { day: shortDay(format, view.renewsAt), price })
        : fmt(words.renewsEach[view.interval], { price });
    }
  }
}

export type LongerOffer = { line: string; how: string };

// The app never changes a plan's length mid-period, so this says how to pay every 3 months instead of offering a charge.
export function longerOffer(
  words: PlanWords,
  format: Format,
  view: PlanView,
  offer: Me["billing"]["offer"],
): LongerOffer | null {
  if (view.kind !== "paid") return null;
  if (view.ending || view.interval === "3month" || !offer[view.plan].includes("3month"))
    return null;
  const saved = threeMonthSavingsUsd(view.plan);
  const price = planPriceIn(format, view.plan, "3month");
  const how = view.renewsAt
    ? fmt(words.how.paidBefore, { day: shortDay(format, view.renewsAt) })
    : words.how.paid;
  return {
    line:
      saved > 0
        ? fmt(words.longerSaves, { price, saved: usdIn(format, saved) })
        : fmt(words.longer, { price }),
    how,
  };
}
