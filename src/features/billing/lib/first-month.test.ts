import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { FIRST_MONTH } from "@/config/plans";
import type { SessionUser } from "@/features/auth/lib/types";
import { resetEnvForTests } from "@/lib/env";
import { dodoId, installFakeDodo, type FakeDodo, type FakeDodoDiscount } from "./dodo-testing";
import { firstMonthOpen, firstMonthProblems, firstMonthShown } from "./first-month";
import { createCheckoutUrl } from "./index";
import { lookupPromo, resetPromoCacheForTests, type Promo } from "./promo";
import type { KnownBilling } from "./trial";

const MONTH = dodoId("pdt", "promonth");
const DODO = {
  DODO_API_KEY: "dodo_test_apikey_for_first_month",
  DODO_ENVIRONMENT: undefined,
  DODO_WEBHOOK_SECRET: `whsec_${Buffer.from("otto-first-month-test-key").toString("base64")}`,
  BILLING_SIGNING_SECRET: "billing_signing_secret_for_first_month",
  NEXT_PUBLIC_APP_URL: "https://otto.example",
  DODO_PRO_MONTH_PRODUCT_ID: MONTH,
};
// As docs/first-month.md says to make it.
const RIGHT: FakeDodoDiscount = {
  code: FIRST_MONTH.code,
  type: "flat",
  amount: 500,
  subscription_cycles: 1,
  customer_eligibility: "first_time",
  restricted_to: [MONTH],
  currency_options: [{ currency: "USD", max_amount_possible: 500 }],
};
const user = { id: "u1", email: "new@example.com", plan: "free" } as SessionUser;
const never: KnownBilling = {
  planStatus: null,
  billingSubscriptionId: null,
  billingCustomerId: null,
  trials: [],
};
const paidBefore: KnownBilling = { ...never, trials: [{ kind: "paid" }] };

let dodo: FakeDodo;

beforeEach(() => {
  for (const [name, value] of Object.entries(DODO)) vi.stubEnv(name, value);
  resetEnvForTests();
  resetPromoCacheForTests();
  dodo = installFakeDodo();
  FIRST_MONTH.on = true;
  for (const level of ["info", "warn", "error"] as const) {
    vi.spyOn(console, level).mockImplementation(() => undefined);
  }
});
afterEach(() => {
  FIRST_MONTH.on = false;
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  resetEnvForTests();
});

const checkout = (known: KnownBilling, firstMonth = true) =>
  createCheckoutUrl(user, "pro", "month", null, null, known, firstMonth);
const codesSent = () =>
  dodo
    .callsTo("POST /checkouts")
    .map(({ body }) => (body as { discount_codes?: string[] }).discount_codes);

describe("the first-month price", () => {
  it("is off until the switch is on", async () => {
    FIRST_MONTH.on = false;
    dodo.discounts.push(RIGHT);
    expect(firstMonthShown()).toBe(false);
    expect(await firstMonthOpen(user, never)).toBe(false);
    await expect(checkout(never)).rejects.toMatchObject({ code: "offer_unavailable" });
    expect(codesSent()).toEqual([]);
  });

  it("opens the checkout with the code for an account that never paid", async () => {
    dodo.discounts.push(RIGHT);
    expect(await firstMonthOpen(user, never)).toBe(true);
    await checkout(never);
    expect(codesSent()).toEqual([[FIRST_MONTH.code]]);
  });

  it("is once per account", async () => {
    dodo.discounts.push(RIGHT);
    expect(await firstMonthOpen(user, paidBefore)).toBe(false);
    await expect(checkout(paidBefore)).rejects.toMatchObject({ code: "offer_unavailable" });
    expect(codesSent()).toEqual([]);
  });

  it("never opens at another price: the code is missing, wrong or turned down", async () => {
    await expect(checkout(never)).rejects.toMatchObject({ code: "offer_unavailable" });
    resetPromoCacheForTests();
    dodo.discounts.push({ ...RIGHT, subscription_cycles: null });
    await expect(checkout(never)).rejects.toMatchObject({ code: "offer_unavailable" });
    expect(codesSent()).toEqual([]);

    resetPromoCacheForTests();
    dodo.discounts.splice(0, 1, RIGHT);
    dodo.failNext("POST /checkouts", 422);
    await expect(checkout(never)).rejects.toMatchObject({ code: "offer_unavailable" });
    expect(codesSent()).toEqual([[FIRST_MONTH.code]]);
  });

  it("charges the usual price to a page that showed the usual price", async () => {
    dodo.discounts.push(RIGHT);
    await checkout(never, false);
    expect(codesSent()).toEqual([undefined]);
  });

  it("never works from a ?code= link", async () => {
    dodo.discounts.push(RIGHT);
    expect(await lookupPromo(FIRST_MONTH.code)).toBeNull();
  });

  it("names each way the code in Dodo could charge something else", () => {
    const promo: Promo = {
      code: FIRST_MONTH.code,
      off: { kind: "amount", cents: 500 },
      cycles: 1,
      startsAt: null,
      expiresAt: null,
      productIds: [MONTH],
      customers: "new",
    };
    const quarter: Promo["off"] = { kind: "percent", percent: 25, capCents: null };
    expect(firstMonthProblems(promo, MONTH)).toEqual([]);
    expect(firstMonthProblems({ ...promo, off: quarter }, MONTH)).toEqual([]);
    const wrong: (Promo | null)[] = [
      null,
      { ...promo, off: { kind: "amount", cents: 400 } },
      { ...promo, cycles: null },
      { ...promo, customers: "any" },
      { ...promo, productIds: ["pdt_other"] },
    ];
    for (const one of wrong) expect(firstMonthProblems(one, MONTH)).toHaveLength(1);
  });
});
