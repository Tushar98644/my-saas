import {
  BILLING_INTERVALS,
  DEFAULT_INTERVAL,
  PAID_PLANS,
  PLAN_ORDER,
  type BillingInterval,
  type PaidPlanId,
  type PlanId,
} from "@/config/plans";

export type Offer = Partial<Record<PaidPlanId, readonly BillingInterval[]>>;

export type OfferCard = {
  plan: PaidPlanId;
  interval: BillingInterval;
};

export type UpgradeOffer = {
  cards: OfferCard[];
  intervals: BillingInterval[];
  interval: BillingInterval;
};

const rank = (plan: PlanId) => PLAN_ORDER.indexOf(plan);

export function upgradeOffer({
  current,
  offer,
  picked,
}: {
  current: PlanId;
  offer: Offer;
  picked: BillingInterval;
}): UpgradeOffer {
  const plans = PAID_PLANS.filter(
    (plan) => rank(plan) > rank(current) && (offer[plan]?.length ?? 0) > 0,
  );
  if (plans.length === 0) return { cards: [], intervals: [], interval: picked };
  const intervals = BILLING_INTERVALS.filter((interval) =>
    plans.some((plan) => offer[plan]?.includes(interval)),
  );
  const interval = intervals.includes(picked)
    ? picked
    : intervals.includes(DEFAULT_INTERVAL)
      ? DEFAULT_INTERVAL
      : (intervals[0] ?? DEFAULT_INTERVAL);
  const cards = plans.map((plan) => ({
    plan,
    interval: offer[plan]?.includes(interval) ? interval : DEFAULT_INTERVAL,
  }));
  return { cards, intervals, interval };
}
