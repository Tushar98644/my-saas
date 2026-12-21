import type { NextRequest, NextResponse } from "next/server";
import type { BillingInterval, PaidPlanId } from "@/config/plans";

export const PROMO_PARAM = "code";
export const PROMO_COOKIE = "otto_promo";
export const PROMO_COOKIE_DAYS = 14;
export const PROMO_COOKIE_MAX_AGE_S = PROMO_COOKIE_DAYS * 24 * 60 * 60;
export const PROMO_METADATA_KEY = "promo";

const CODE = /^[A-Z0-9]{3,32}$/;

export function parsePromoCode(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const code = value.trim().toUpperCase();
  return CODE.test(code) ? code : null;
}

// Reads a Cookie header or document.cookie.
export function promoCodeFromCookies(cookies: string | null | undefined): string | null {
  const prefix = `${PROMO_COOKIE}=`;
  const entry = cookies
    ?.split(";")
    .map((part) => part.trim())
    .find((part) => part.startsWith(prefix));
  return entry ? parsePromoCode(entry.slice(prefix.length)) : null;
}

// Sign-in links carry their own ?code=, which is never a promo code.
export function keepPromoCode<R extends NextResponse>(request: NextRequest, response: R): R {
  const code = parsePromoCode(request.nextUrl.searchParams.get(PROMO_PARAM));
  if (!code || request.nextUrl.pathname.startsWith("/auth/")) return response;
  response.cookies.set(PROMO_COOKIE, code, {
    path: "/",
    sameSite: "lax",
    secure: request.nextUrl.protocol === "https:",
    httpOnly: false,
    maxAge: PROMO_COOKIE_MAX_AGE_S,
  });
  return response;
}

export type PromoOff =
  { kind: "percent"; percent: number; capCents: number | null } | { kind: "amount"; cents: number };

export type PromoCustomers = "any" | "new" | "existing";

// A covered plan; interval names the one billing period covered when the plan sells more than one.
export type PromoPlan = { plan: PaidPlanId; interval: BillingInterval | null };

// "excluded": the paid monthly product has the code but the trial doesn't; "only": the reverse.
export type PromoTrial = "excluded" | "only";

// What the pricing page may say about a code: every field comes from Dodo or the products on sale.
export type PromoOffer = {
  code: string;
  off: PromoOff;
  cycles: number | null;
  interval: BillingInterval | null;
  plans: PromoPlan[];
  trial: PromoTrial | null;
  expiresAt: string | null;
  customers: PromoCustomers;
};
