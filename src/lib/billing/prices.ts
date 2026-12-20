import {
  PLANS,
  PRICES_USD,
  PRO_FROM_USD,
  PRO_TRIAL,
  type BillingInterval,
  type PaidPlanId,
} from "@/config/plans";

export const INTERVAL_NAMES: Record<BillingInterval, string> = {
  "2week": "2 weeks",
  month: "1 month",
  "3month": "3 months",
};

// After a price: "$12 every 2 weeks", "$20 a month".
export const PER_INTERVAL: Record<BillingInterval, string> = {
  "2week": "every 2 weeks",
  month: "a month",
  "3month": "every 3 months",
};

// After "/" or "each": "$12/2 weeks", "renews each month".
const INTERVAL_UNITS: Record<BillingInterval, string> = {
  "2week": "2 weeks",
  month: "month",
  "3month": "3 months",
};

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  trailingZeroDisplay: "stripIfInteger",
});

export function formatUsd(amount: number): string {
  return usd.format(amount);
}

export function planPrice(plan: PaidPlanId, interval: BillingInterval): string {
  return usd.format(PRICES_USD[plan][interval]);
}

export function planPriceLabel(plan: PaidPlanId, interval: BillingInterval): string {
  return `${planPrice(plan, interval)}/${INTERVAL_UNITS[interval]}`;
}

// What 3 months cost paid month by month, less the 3-month price, in whole cents.
export function threeMonthSavingsUsd(plan: PaidPlanId): number {
  const saved = Math.round((PRICES_USD[plan].month * 3 - PRICES_USD[plan]["3month"]) * 100);
  return Math.max(0, saved) / 100;
}

// The 3-month price spread over its months, to the cent: $40 is $13.33 a month.
export function perMonthUsd(plan: PaidPlanId): number {
  return Math.round((PRICES_USD[plan]["3month"] / 3) * 100) / 100;
}

// The same price by the week, so the three lengths compare: $20 a month is $4.62 a week.
const WEEKS: Record<BillingInterval, number> = { "2week": 2, month: 52 / 12, "3month": 13 };
export function perWeekUsd(plan: PaidPlanId, interval: BillingInterval): number {
  return Math.round((PRICES_USD[plan][interval] / WEEKS[interval]) * 100) / 100;
}

export function perMonth(plan: PaidPlanId): string {
  return usd.format(perMonthUsd(plan));
}

export function proFromPrice(): string {
  return usd.format(PRO_FROM_USD);
}

export function priceSentence(plan: PaidPlanId, interval: BillingInterval): string {
  const price = planPrice(plan, interval);
  if (interval === "3month") {
    const saved = threeMonthSavingsUsd(plan);
    return saved > 0
      ? `${price} every 3 months, about ${perMonth(plan)} a month. ${usd.format(saved)} less than paying monthly.`
      : `${price} every 3 months. Cancel anytime.`;
  }
  return `${price} ${PER_INTERVAL[interval]}. Cancel anytime.`;
}

export function trialOffer(): string {
  return `${PLANS[PRO_TRIAL.plan].name} for ${PRO_TRIAL.days} days`;
}

export function trialHeadline(): string {
  return `Try ${trialOffer()}`;
}

export function endsTrialSentence(plan: PaidPlanId, interval: BillingInterval): string {
  return `Ends your ${PLANS[PRO_TRIAL.plan].name} trial today and starts ${PLANS[plan].name} at ${planPriceLabel(plan, interval)}.`;
}

export function trialPrice(): string {
  return usd.format(PRO_TRIAL.priceUsd);
}

export function trialSentence(): string {
  const { days, interval, plan, priceUsd } = PRO_TRIAL;
  return `${usd.format(priceUsd)} for ${days} days, then ${planPrice(plan, interval)} ${PER_INTERVAL[interval]}. Cancel anytime before the trial ends.`;
}
