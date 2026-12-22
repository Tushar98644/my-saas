import {
  BILLING_INTERVALS,
  FIRST_MONTH,
  PAID_PLANS,
  PRO_TRIAL,
  type BillingInterval,
  type PaidPlanId,
} from "@/config/plans";
import { log } from "@/lib/log";
import { getDiscountByCode, type DodoDiscount } from "./dodo";
import { offeredIntervals, productId, trialOffered, trialProductId } from "./intervals";
import { billingMode } from "./mode";
import {
  parsePromoCode,
  type PromoCustomers,
  type PromoOff,
  type PromoOffer,
  type PromoPlan,
  type PromoTrial,
} from "./promo-code";

export { parsePromoCode, type PromoOffer } from "./promo-code";

const CACHE_MS = 5 * 60 * 1000;
const CACHE_LIMIT = 200;
const BASIS_POINTS = 10_000;

const CUSTOMERS: ReadonlyMap<string, PromoCustomers> = new Map([
  ["any", "any"],
  ["first_time", "new"],
  ["existing", "existing"],
]);

export type Promo = {
  code: string;
  off: PromoOff | null;
  cycles: number | null;
  startsAt: number | null;
  expiresAt: string | null;
  productIds: string[];
  customers: PromoCustomers;
};

const cache = new Map<string, { at: number; promo: Promo | null }>();

export function resetPromoCacheForTests(): void {
  cache.clear();
}

// Null for a code Dodo doesn't know, or one expired, used up, not started or only for named customers.
export async function lookupPromo(raw: unknown, now = Date.now()): Promise<Promo | null> {
  const code = parsePromoCode(raw);
  // The first-month code works only through its own offer (first-month.ts), never from a ?code= link.
  if (!code || code === FIRST_MONTH.code) return null;
  return readPromo(code, now);
}

export async function readPromo(code: string, now = Date.now()): Promise<Promo | null> {
  if (billingMode() !== "dodo") return null;
  const hit = cache.get(code);
  if (hit && now - hit.at < CACHE_MS) return usable(hit.promo, now);
  let promo: Promo | null;
  try {
    const discount = await getDiscountByCode(code);
    promo = discount ? promoFrom(code, discount) : null;
  } catch (error) {
    log.warn("billing.promo_lookup_failed", { code }, error);
    return null;
  }
  if (cache.size >= CACHE_LIMIT) cache.delete(cache.keys().next().value!);
  cache.set(code, { at: now, promo });
  return usable(promo, now);
}

function usable(promo: Promo | null, now: number): Promo | null {
  if (!promo) return null;
  if (promo.startsAt !== null && promo.startsAt > now) return null;
  if (promo.expiresAt !== null && Date.parse(promo.expiresAt) <= now) return null;
  return promo;
}

function promoFrom(code: string, discount: DodoDiscount): Promo | null {
  const customers = CUSTOMERS.get(discount.customer_eligibility ?? "any");
  if (!customers) return null;
  const { usage_limit: limit, times_used: used } = discount;
  if (limit != null && (used ?? 0) >= limit) return null;
  const expiresAt = discount.expires_at ?? null;
  if (expiresAt !== null && Number.isNaN(Date.parse(expiresAt))) return null;
  const startsAt = discount.starts_at ? Date.parse(discount.starts_at) : null;
  if (startsAt !== null && Number.isNaN(startsAt)) return null;
  const cycles = discount.subscription_cycles ?? null;
  return {
    code,
    off: offOf(discount),
    cycles: cycles !== null && cycles > 0 ? cycles : null,
    startsAt,
    expiresAt,
    productIds: discount.restricted_to ?? [],
    customers,
  };
}

// Percentages are basis points; a flat code's dollar amount is its USD option, or amount in cents without options.
function offOf(discount: DodoDiscount): PromoOff | null {
  const options = discount.currency_options ?? [];
  const usd = options.find((option) => option.currency.toUpperCase() === "USD");
  const usdCents = usd?.max_amount_possible ?? null;
  if (discount.type === "percentage") {
    if (discount.amount <= 0 || discount.amount > BASIS_POINTS) return null;
    return { kind: "percent", percent: discount.amount / 100, capCents: usdCents };
  }
  if (discount.type !== "flat") return null;
  const cents = options.length === 0 ? discount.amount : usdCents;
  return cents && cents > 0 ? { kind: "amount", cents } : null;
}

export function promoCovers(promo: Promo, product: string): boolean {
  return promo.productIds.length === 0 || promo.productIds.includes(product);
}

type SaleProduct = { id: string; plan: PaidPlanId; interval: BillingInterval; trial: boolean };

function productsOnSale(): SaleProduct[] {
  const products: SaleProduct[] = [];
  for (const plan of PAID_PLANS) {
    for (const interval of offeredIntervals(plan)) {
      const id = productId(plan, interval);
      if (id) products.push({ id, plan, interval, trial: false });
    }
  }
  const trial = trialProductId();
  if (trialOffered() && trial) {
    products.push({ id: trial, plan: PRO_TRIAL.plan, interval: PRO_TRIAL.interval, trial: true });
  }
  return products;
}

function intervalsOf(products: SaleProduct[], plan: PaidPlanId): BillingInterval[] {
  return BILLING_INTERVALS.filter((interval) =>
    products.some((product) => product.plan === plan && product.interval === interval),
  );
}

// Every length on sale reads as the plan alone; fewer are named one by one (2 of the 3 Pro lengths too).
function planCoverage(plan: PaidPlanId, sale: SaleProduct[], covered: SaleProduct[]): PromoPlan[] {
  const periods = intervalsOf(covered, plan);
  if (periods.length === 0) return [];
  if (periods.length === intervalsOf(sale, plan).length) return [{ plan, interval: null }];
  return periods.map((interval) => ({ plan, interval }));
}

// Undefined when the trial and another Pro period have the code but paid monthly doesn't: too odd for one line.
function trialCoverage(sale: SaleProduct[], covered: SaleProduct[]): PromoTrial | null | undefined {
  const trial = sale.find((product) => product.trial);
  if (!trial) return null;
  const paid = (products: SaleProduct[]) =>
    products.filter((product) => !product.trial && product.plan === trial.plan);
  const monthly = (products: SaleProduct[]) =>
    products.some((product) => product.interval === trial.interval);
  const paidCovered = paid(covered);
  if (!covered.includes(trial)) return monthly(paidCovered) ? "excluded" : null;
  if (monthly(paidCovered) || !monthly(paid(sale))) return null;
  return paidCovered.length > 0 ? undefined : "only";
}

// The pricing line's facts; null when the code covers nothing on sale, an odd mix, or a saving not in dollars.
export function promoOffer(promo: Promo): PromoOffer | null {
  if (!promo.off) return null;
  const sale = productsOnSale();
  const covered = sale.filter((product) => promoCovers(promo, product.id));
  const trial = trialCoverage(sale, covered);
  if (covered.length === 0 || trial === undefined) return null;
  const intervals = new Set(covered.map((product) => product.interval));
  const [interval] = intervals;
  return {
    code: promo.code,
    off: promo.off,
    cycles: promo.cycles,
    interval: intervals.size === 1 && interval ? interval : null,
    plans: PAID_PLANS.flatMap((plan) => planCoverage(plan, sale, covered)),
    trial,
    expiresAt: promo.expiresAt,
    customers: promo.customers,
  };
}
