import { upgradeOffer } from "@/components/account/upgrade-offer";
import { ROUTES, upgradeHref } from "@/components/site/routes";
import {
  isPaidPlan,
  isTrialing,
  PLAN_ORDER,
  PLANS,
  PRICES_USD,
  PRO_TRIAL,
  REFERENCE_MONTHLY_USD,
  referenceDiscountPercent,
  SHOW_REFERENCE_PRICES,
  type BillingInterval,
  type PaidPlanId,
  type PlanId,
} from "@/config/plans";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import { yearlySavingsPercent } from "@/lib/billing/prices";
import type { PlanPrice } from "./plan-card";
import { priceCopy, usd, type PriceCopy, type PricingMessages } from "./price-copy";

// What the plan cards read; the pricing page hands these to its client islands.
export type PlanMessages = Pick<PricingMessages, "prices" | "features" | "plans" | "copy">;

export type PlanViewer = {
  plan: PlanId;
  interval: BillingInterval | null;
  trialEndsAt?: number | null;
  cancelScheduled?: boolean;
};

export type PlanCta = { href: string; label: string; primary: boolean };

export type PlanBadge = { label: string; tone: "ink" | "neutral" };

export type PlanCardState = {
  plan: PlanId;
  interval: BillingInterval;
  cta: PlanCta | null;
  manage: boolean;
  badge: PlanBadge | null;
  notes: string[];
};

export type PlanCards = {
  cards: PlanCardState[];
  intervals: BillingInterval[];
  first: PlanId | null;
};

type Words = { t: PlanMessages; format: Format; prices: PriceCopy };

const rank = (plan: PlanId) => PLAN_ORDER.indexOf(plan);

// Only says when a plan can't be bought for the period picked; prices speak for themselves.
function priceNotes(
  { t }: Words,
  interval: BillingInterval,
  picked: BillingInterval,
  choosing: boolean,
): string[] {
  return choosing && picked !== interval ? [t.plans.monthlyOnly] : [];
}

function currentNotes(
  { t, prices }: Words,
  viewer: PlanViewer,
  plan: PaidPlanId,
  interval: BillingInterval,
): string[] {
  if (isTrialing(viewer)) {
    return viewer.cancelScheduled
      ? [fmt(t.plans.wontStart, { plan: PLANS[plan].name })]
      : [
          fmt(t.plans.thenPrice, { priceLabel: prices.planPriceLabel(plan, interval) }),
          t.plans.trialEmail,
        ];
  }
  return viewer.cancelScheduled ? [t.plans.setToEnd] : [];
}

// Free's own card shows no badge: it needs no button, and the paid cards beside it say what to do.
function currentBadge({ t, prices }: Words, viewer: PlanViewer): PlanBadge | null {
  if (!isPaidPlan(viewer.plan)) return null;
  return {
    label: viewer.trialEndsAt
      ? fmt(t.plans.currentTrial, { day: prices.trialEndDay(viewer.trialEndsAt) })
      : t.plans.currentPlan,
    tone: "neutral",
  };
}

// Mirrors the upgrade dialog's rules (upgrade-offer.ts), so a button here never offers what the account page would refuse.
export function planCards({
  t,
  format,
  plans,
  offer,
  picked,
  trial,
  viewer,
}: {
  t: PlanMessages;
  format: Format;
  plans: readonly PlanId[];
  offer: Record<PaidPlanId, readonly BillingInterval[]>;
  picked: BillingInterval;
  trial: boolean;
  viewer: PlanViewer | null;
}): PlanCards {
  const prices = priceCopy(t, format);
  const words: Words = { t, format, prices };
  const popular: PlanBadge = { label: t.plans.popular, tone: "ink" };
  const current = viewer?.plan ?? "free";
  const upgrade = upgradeOffer({
    current,
    offer,
    picked,
    trial: trial && current === "free",
    onTrial: viewer !== null && isTrialing(viewer),
    currentInterval: viewer?.interval ?? null,
  });
  const choosing = upgrade.intervals.length > 1;
  const base = upgrade.intervals.length > 0 ? upgrade.interval : (viewer?.interval ?? picked);
  const buyable = upgrade.cards.filter((card) => !card.current);
  const recommended: PlanId | null =
    current === "free" && buyable.some((card) => card.plan === "pro") ? "pro" : null;
  const primary = recommended ?? buyable[0]?.plan ?? null;
  const includedIn = fmt(t.plans.includedIn, { plan: PLANS[current].name });

  const cards = plans.map((plan): PlanCardState => {
    const own = viewer !== null && viewer.plan === plan;
    if (!isPaidPlan(plan)) {
      if (viewer === null) {
        return {
          plan,
          interval: "month",
          cta: { href: ROUTES.studio, label: t.plans.freeCta, primary: false },
          manage: false,
          badge: null,
          notes: [t.copy.free.note],
        };
      }
      return {
        plan,
        interval: "month",
        cta: null,
        manage: false,
        badge: own ? currentBadge(words, viewer) : null,
        notes: own ? [] : [includedIn],
      };
    }
    const card = buyable.find((entry) => entry.plan === plan);
    if (card) {
      const name = PLANS[plan].name;
      const label = card.trial
        ? prices.trialHeadline()
        : card.endsTrial
          ? fmt(t.plans.startNow, { plan: name })
          : viewer
            ? fmt(t.plans.upgradeTo, { plan: name })
            : fmt(t.plans.get, { plan: name });
      const notes = card.endsTrial ? [prices.endsTrialSentence(plan, card.interval)] : [];
      return {
        plan,
        interval: card.interval,
        cta: { href: upgradeHref(plan, card.interval), label, primary: plan === primary },
        manage: false,
        badge: plan === "pro" ? popular : null,
        notes: [...notes, ...priceNotes(words, card.interval, base, choosing)],
      };
    }
    if (own && viewer) {
      const interval = viewer.interval ?? PRO_TRIAL.interval;
      return {
        plan,
        interval,
        cta: null,
        manage: true,
        badge: currentBadge(words, viewer),
        notes: currentNotes(words, viewer, plan, interval),
      };
    }
    const interval = offer[plan].includes(base) ? base : "month";
    return {
      plan,
      interval,
      cta: null,
      manage: false,
      badge: plan === "pro" ? popular : null,
      notes: rank(plan) < rank(current) ? [includedIn] : [t.plans.notOnPeriod],
    };
  });

  const first = recommended ?? (viewer && plans.includes(current) ? current : null);
  return { cards, intervals: upgrade.intervals, first };
}

export function closingCta({
  t,
  format,
  offer,
  trial,
  viewer,
}: {
  t: PlanMessages;
  format: Format;
  offer: Record<PaidPlanId, readonly BillingInterval[]>;
  trial: boolean;
  viewer: PlanViewer | null;
}): PlanCta | null {
  if (viewer && isPaidPlan(viewer.plan)) return null;
  const { cards } = planCards({
    t,
    format,
    plans: ["pro"],
    offer,
    picked: PRO_TRIAL.interval,
    trial,
    viewer,
  });
  return cards[0]?.cta ?? null;
}

// A card's price for the period it sells: the reference price and its discount, or the yearly saving.
export function priceOf(
  t: PlanMessages,
  format: Format,
  plan: PlanId,
  interval: BillingInterval,
): PlanPrice {
  const period = (of: BillingInterval) => ({
    period: t.plans.period[of].short,
    spoken: t.plans.period[of].spoken,
  });
  if (!isPaidPlan(plan)) return { amount: usd(format, 0), ...period("month") };
  const price: PlanPrice = {
    amount: usd(format, PRICES_USD[plan][interval]),
    ...period(interval),
  };
  if (interval === "month" && SHOW_REFERENCE_PRICES) {
    price.reference = usd(format, REFERENCE_MONTHLY_USD[plan]);
    price.badge = fmt(t.plans.discount, {
      percent: format.number(referenceDiscountPercent(plan)),
    });
  }
  if (interval === "year") {
    const savings = yearlySavingsPercent(plan);
    if (savings > 0) price.badge = fmt(t.plans.yearlySavings, { percent: format.number(savings) });
  }
  return price;
}
