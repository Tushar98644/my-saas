import {
  BILLING_INTERVALS,
  DEFAULT_INTERVAL,
  PAID_PLANS,
  PRO_TRIAL,
  type BillingInterval,
  type PaidPlanId,
} from "@/config/plans";
import { env } from "@/lib/env";
import { isDodoId } from "./dodo-status";
import { billingMode } from "./mode";

function productIds(): Record<PaidPlanId, Partial<Record<BillingInterval, string>>> {
  const e = env();
  return {
    pro: {
      week: e.DODO_PRO_WEEK_PRODUCT_ID,
      month: e.DODO_PRO_MONTH_PRODUCT_ID,
      "3month": e.DODO_PRO_3MONTH_PRODUCT_ID,
    },
  };
}

export function productId(plan: PaidPlanId, interval: BillingInterval): string | undefined {
  return productIds()[plan][interval];
}

// Products sold until 2026-12-18 (Pro and Max, monthly and yearly) and 2026-12-20 (Pro for 2 weeks): never sold
// again, but a subscription still on one reads as Pro, a yearly one as the longest length sold now.
function legacyProducts(): (ProductPlan & { legacyId: string })[] {
  const e = env();
  const month = (id: string | undefined) => ({
    id,
    plan: "pro" as const,
    interval: "month" as const,
  });
  const year = (id: string | undefined) => ({
    id,
    plan: "pro" as const,
    interval: "3month" as const,
  });
  const week = { plan: "pro" as const, interval: "week" as const };
  return [
    { ...week, id: e.DODO_PRO_2WEEK_PRODUCT_ID },
    month(e.DODO_PRO_MONTHLY_PRODUCT_ID),
    year(e.DODO_PRO_YEARLY_PRODUCT_ID),
    month(e.DODO_MAX_MONTHLY_PRODUCT_ID),
    year(e.DODO_MAX_YEARLY_PRODUCT_ID),
  ].flatMap(({ id, ...plan }) => (id ? [{ ...plan, legacyId: id }] : []));
}

export function trialProductId(): string | undefined {
  return env().DODO_PRO_TRIAL_PRODUCT_ID;
}

export function topupProductId(): string | undefined {
  return env().DODO_TOPUP_PRODUCT_ID;
}

// Prepaid credit is shown and sold only once its product is set, in mock mode too.
export function creditOffered(): boolean {
  const mode = billingMode();
  const id = topupProductId();
  if (!id || mode === "disabled") return false;
  return mode === "mock" || isDodoId("pdt", id);
}

export function offeredIntervals(plan: PaidPlanId = "pro"): BillingInterval[] {
  if (billingMode() === "mock") return [...BILLING_INTERVALS];
  return BILLING_INTERVALS.filter(
    (interval) => interval === DEFAULT_INTERVAL || productId(plan, interval) !== undefined,
  );
}

// The $1 Pro trial is no longer offered (owner, 2026-12-18). The billing code stays for anyone still on one.
// Tests that cover the trial itself set `on` back to true.
export const trialSwitch = { on: false };

export function trialOffered(): boolean {
  if (!trialSwitch.on) return false;
  const mode = billingMode();
  return mode === "mock" || (mode === "dodo" && trialProductId() !== undefined);
}

export type BillingOffer = Record<PaidPlanId, BillingInterval[]>;

export function billingOffer(): BillingOffer {
  return { pro: offeredIntervals("pro") };
}

export type ProductPlan = { plan: PaidPlanId; interval: BillingInterval };

export function planForProduct(id: string | null | undefined): ProductPlan | null {
  if (!id) return null;
  if (id === trialProductId()) return { plan: PRO_TRIAL.plan, interval: PRO_TRIAL.interval };
  for (const plan of PAID_PLANS) {
    const interval = BILLING_INTERVALS.find((candidate) => productId(plan, candidate) === id);
    if (interval) return { plan, interval };
  }
  const legacy = legacyProducts().find((product) => product.legacyId === id);
  return legacy ? { plan: legacy.plan, interval: legacy.interval } : null;
}

export function paidProductIds(): string[] {
  return [
    ...PAID_PLANS.flatMap((plan) => BILLING_INTERVALS.map((interval) => productId(plan, interval))),
    trialProductId(),
    ...legacyProducts().map((product) => product.legacyId),
  ].filter((id): id is string => id !== undefined);
}
