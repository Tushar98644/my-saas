import { dollars } from "@/config/offer";
import { PRICES_USD, type BillingInterval, type PaidPlanId } from "@/config/plans";
import type { Format } from "@/i18n/intl";

export const usdIn = dollars;

export function planPriceIn(format: Format, plan: PaidPlanId, interval: BillingInterval): string {
  return usdIn(format, PRICES_USD[plan][interval]);
}
