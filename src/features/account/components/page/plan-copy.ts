import type { Me } from "@/features/account/components/use-me";
import {
  DEFAULT_INTERVAL,
  isPaidPlan,
  isTrialing,
  PLANS,
  PRO_TRIAL,
  type BillingInterval,
  type PaidPlanId,
} from "@/config/plans";
import {
  planPriceIn,
  trialPriceIn,
  usdIn,
} from "@/features/account/components/upgrade/local-prices";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import { threeMonthSavingsUsd } from "@/features/billing/lib/prices";
import { DAY_MS } from "@/lib/time";

export type PlanWords = Messages["account"]["plan"];

export type PlanView =
  | { kind: "free"; trialOffered: boolean }
  | { kind: "held" }
  | { kind: "trial"; plan: PaidPlanId; interval: BillingInterval; endsAt: number; ending: boolean }
  | {
      kind: "paid";
      plan: PaidPlanId;
      interval: BillingInterval;
      renewsAt: number | null;
      endsAt: number | null;
      ending: boolean;
    };

type PillTone = "live" | "pass" | "warn" | "fail" | "neutral";
export type Pill = { label: string; tone: PillTone };
export type PriceParts = { amount: string; per: string | null; note: string | null };

export function planView(me: Me): PlanView | null {
  const user = me.user;
  if (!user) return null;
  if (me.billing.paymentIssue === true) return { kind: "held" };
  if (!isPaidPlan(user.plan)) {
    return {
      kind: "free",
      trialOffered: me.billing.trial === true && me.billing.mode !== "disabled",
    };
  }
  const ending = me.billing.cancelScheduled === true;
  const interval = user.planInterval ?? DEFAULT_INTERVAL;
  if (isTrialing(user) && user.trialEndsAt != null) {
    return { kind: "trial", plan: user.plan, interval, endsAt: user.trialEndsAt, ending };
  }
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
  return view.kind === "trial" || view.kind === "paid" ? PLANS[view.plan].name : PLANS.free.name;
}

const SHORT_DAY = { month: "short", day: "numeric" } as const;

// "Nov 23", as features/billing/lib/usage/usage-copy's trialEndDay writes it in English.
export function shortDay(format: Format, at: number): string {
  return format.date(at, SHORT_DAY);
}

function daysLeft(words: PlanWords, format: Format, endsAt: number, now: number): string {
  const days = Math.max(0, Math.ceil((endsAt - now) / DAY_MS));
  if (days === 0) return words.endsToday;
  return format.plural(words.daysLeft, days);
}

// `now` is 0 until the browser's clock is read, and then the pill says only "Trial".
export function planPill(words: PlanWords, format: Format, view: PlanView, now: number): Pill {
  const pills = words.pills;
  switch (view.kind) {
    case "free":
      return { label: pills.current, tone: "neutral" };
    case "held":
      return { label: pills.failed, tone: "fail" };
    case "trial":
      if (view.ending) {
        return { label: fmt(pills.ends, { day: shortDay(format, view.endsAt) }), tone: "warn" };
      }
      return {
        label:
          now > 0
            ? fmt(pills.trialLeft, { left: daysLeft(words, format, view.endsAt, now) })
            : pills.trial,
        tone: "live",
      };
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
    case "trial":
      return view.ending
        ? { amount: trialPriceIn(format), per: null, note: words.nothingMore }
        : {
            amount: planPriceIn(format, view.plan, view.interval),
            per: words.per[view.interval],
            note: fmt(words.from, { day: shortDay(format, view.endsAt) }),
          };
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

function trialSentenceIn(words: PlanWords, format: Format): string {
  return fmt(words.trialSentence[PRO_TRIAL.interval], {
    price: trialPriceIn(format),
    days: PRO_TRIAL.days,
    plan: planPriceIn(format, PRO_TRIAL.plan, PRO_TRIAL.interval),
  });
}

export function nextStep(words: PlanWords, format: Format, view: PlanView): string {
  switch (view.kind) {
    case "free": {
      const base = fmt(words.free, {
        fixes: PLANS.free.limits.fix,
        tailors: PLANS.free.limits.tailor,
      });
      return view.trialOffered
        ? // The usage card right below already shows Free's counts, so the trial line stands alone.
          fmt(words.tryPro, { pro: PLANS.pro.name, trial: trialSentenceIn(words, format) })
        : base;
    }
    case "held":
      return fmt(words.held, { title: words.heldTitle, detail: words.heldDetail });
    case "trial": {
      const day = shortDay(format, view.endsAt);
      const name = PLANS[view.plan].name;
      return view.ending
        ? fmt(words.trialEnding, { day, name })
        : fmt(words.trialStarts[view.interval], {
            trial: trialPriceIn(format),
            day,
            name,
            price: planPriceIn(format, view.plan, view.interval),
          });
    }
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
  if (view.kind !== "trial" && view.kind !== "paid") return null;
  if (view.ending || view.interval === "3month" || !offer[view.plan].includes("3month"))
    return null;
  const saved = threeMonthSavingsUsd(view.plan);
  const until = view.kind === "trial" ? view.endsAt : view.renewsAt;
  const price = planPriceIn(format, view.plan, "3month");
  const how =
    view.kind === "trial"
      ? until
        ? fmt(words.how.trialBefore, { day: shortDay(format, until) })
        : words.how.trial
      : until
        ? fmt(words.how.paidBefore, { day: shortDay(format, until) })
        : words.how.paid;
  return {
    line:
      saved > 0
        ? fmt(words.longerSaves, { price, saved: usdIn(format, saved) })
        : fmt(words.longer, { price }),
    how,
  };
}
