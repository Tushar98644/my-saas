import { upgradeHref } from "@/components/site/routes";
import { DEFAULT_INTERVAL, type BillingInterval, type PaidPlanId } from "@/config/plans";
import type { Me } from "./use-me";

export function upgradeInterval(me: Me | null | undefined, plan: PaidPlanId): BillingInterval {
  const current = me?.user?.planInterval;
  return current && me?.billing.offer[plan].includes(current) ? current : DEFAULT_INTERVAL;
}

export function upgradeLink(
  me: Me | null | undefined,
  plan: PaidPlanId,
  next?: string | null,
): string {
  return upgradeHref(plan, upgradeInterval(me, plan), next);
}
