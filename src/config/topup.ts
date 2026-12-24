import { PLANS, type Feature } from "./plans";

export const TOPUP_LIMITS = {
  minUsd: 5,
  maxUsd: 100,
  maxBalanceUsd: 300,
  presetsUsd: [5, 10, 20],
} as const;

// $1 buys at most what a dollar of a Pro month buys, so a plan stays the better deal.
export function creditCents(feature: Feature): number | null {
  const included = PLANS.pro.limits[feature];
  if (included <= 0) return null;
  return Math.max(1, Math.ceil((PLANS.pro.priceUsd * 100) / included));
}

export function creditBuys(cents: number, feature: Feature): number {
  const price = creditCents(feature);
  return price === null ? 0 : Math.floor(Math.max(0, cents) / price);
}

export function isTopupAmount(usd: number): boolean {
  return Number.isInteger(usd) && usd >= TOPUP_LIMITS.minUsd && usd <= TOPUP_LIMITS.maxUsd;
}

export function centsText(cents: number): string {
  if (cents < 100) return `${cents}¢`;
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    trailingZeroDisplay: "stripIfInteger",
  }).format(cents / 100);
}
