import { NextRequest, NextResponse } from "next/server";
import { afterEach, beforeEach, describe, expect, it, type MockInstance, vi } from "vitest";
import { promoLine } from "@/features/billing/components/promo-line";
import { formatFor } from "@/i18n/intl";
import en from "@/data/texts/en/promo.json";
import { resetEnvForTests } from "@/lib/env";
import { createCheckout, getDiscountByCode } from "./dodo";
import { dodoId, installFakeDodo, type FakeDodo } from "./dodo-testing";
import { lookupPromo, promoCovers, promoOffer, resetPromoCacheForTests, type Promo } from "./promo";
import {
  keepPromoCode,
  parsePromoCode,
  PROMO_COOKIE,
  PROMO_COOKIE_MAX_AGE_S,
  promoCodeFromCookies,
} from "./promo-code";
import { trialSwitch } from "@/features/billing/lib/intervals";

// These tests cover the $1 trial, which is switched off on the site.
beforeEach(() => {
  trialSwitch.on = true;
});
afterEach(() => {
  trialSwitch.on = false;
});

const PRO_MONTH = dodoId("pdt", "promonth");
const PRO_WEEK = dodoId("pdt", "proweek");
const PRO_3MONTH = dodoId("pdt", "pro3month");
const PRO_TRIAL = dodoId("pdt", "protrial");
const NOW = Date.parse("2026-12-01T12:00:00.000Z");
const MINUTE = 60_000;

const DODO = {
  DODO_API_KEY: "dodo_test_apikey_for_promo_tests",
  DODO_ENVIRONMENT: undefined,
  DODO_WEBHOOK_SECRET: `whsec_${Buffer.from("otto-promo-test-webhook-key").toString("base64")}`,
  BILLING_SIGNING_SECRET: "billing_signing_secret_for_promo_tests",
  NEXT_PUBLIC_APP_URL: "https://otto.example",
  DODO_PRO_MONTH_PRODUCT_ID: PRO_MONTH,
  DODO_PRO_WEEK_PRODUCT_ID: undefined,
  DODO_PRO_3MONTH_PRODUCT_ID: undefined,
  DODO_PRO_TRIAL_PRODUCT_ID: PRO_TRIAL,
};

let dodo: FakeDodo;
let warn: MockInstance;

function useEnv(values: Record<string, string | undefined>) {
  for (const [name, value] of Object.entries(values)) vi.stubEnv(name, value);
  resetEnvForTests();
}

const promo = (overrides: Partial<Promo> = {}): Promo => ({
  code: "LAUNCH",
  off: { kind: "percent", percent: 50, capCents: null },
  cycles: 3,
  startsAt: null,
  expiresAt: null,
  productIds: [],
  customers: "any",
  ...overrides,
});

beforeEach(() => {
  useEnv(DODO);
  dodo = installFakeDodo();
  resetPromoCacheForTests();
  vi.spyOn(console, "info").mockImplementation(() => undefined);
  vi.spyOn(console, "error").mockImplementation(() => undefined);
  warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
});

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  resetEnvForTests();
});

describe("parsePromoCode", () => {
  it("uppercases letters and digits, 3 to 32 of them", () => {
    expect(parsePromoCode("producthunt")).toBe("PRODUCTHUNT");
    expect(parsePromoCode("  Reddit50 ")).toBe("REDDIT50");
    expect(parsePromoCode("ABC")).toBe("ABC");
    expect(parsePromoCode("A".repeat(32))).toBe("A".repeat(32));
  });

  it("refuses anything else", () => {
    for (const value of [
      "AB",
      "A".repeat(33),
      "PRODUCT-HUNT",
      "50% OFF",
      "ÜBER",
      "",
      null,
      undefined,
      42,
      ["LAUNCH"],
    ]) {
      expect(parsePromoCode(value)).toBeNull();
    }
  });
});

describe("promoCodeFromCookies", () => {
  it("reads the promo cookie from a Cookie header or document.cookie", () => {
    expect(promoCodeFromCookies(`otto_did=x; ${PROMO_COOKIE}=LAUNCH; other=1`)).toBe("LAUNCH");
    expect(promoCodeFromCookies(`${PROMO_COOKIE}=launch`)).toBe("LAUNCH");
  });

  it("ignores a missing or bad cookie and lookalike names", () => {
    expect(promoCodeFromCookies(null)).toBeNull();
    expect(promoCodeFromCookies("")).toBeNull();
    expect(promoCodeFromCookies(`${PROMO_COOKIE}=no-way`)).toBeNull();
    expect(promoCodeFromCookies(`x${PROMO_COOKIE}=LAUNCH`)).toBeNull();
  });
});

describe("keepPromoCode", () => {
  const keep = (url: string) => keepPromoCode(new NextRequest(url), NextResponse.next());

  it("remembers a ?code= link's code for 14 days without changing the address", () => {
    const res = keep("https://otto.test/pricing?code=producthunt");
    expect(res.headers.get("location")).toBeNull();
    expect(res.cookies.get(PROMO_COOKIE)).toMatchObject({
      value: "PRODUCTHUNT",
      path: "/",
      sameSite: "lax",
      secure: true,
      maxAge: PROMO_COOKIE_MAX_AGE_S,
    });
    expect(PROMO_COOKIE_MAX_AGE_S).toBe(14 * 24 * 60 * 60);
  });

  it("leaves sign-in callbacks, bad codes and plain visits alone", () => {
    for (const url of [
      "https://otto.test/auth/callback?code=ABCDEF123456",
      "https://otto.test/pricing?code=not-a-code",
      "https://otto.test/pricing",
    ]) {
      expect(keep(url).cookies.get(PROMO_COOKIE)).toBeUndefined();
    }
  });
});

describe("lookupPromo", () => {
  it("turns Dodo's percentage code into a promo, from basis points", async () => {
    dodo.discounts.push({
      code: "PRODUCTHUNT",
      type: "percentage",
      amount: 5000,
      subscription_cycles: 3,
      expires_at: "2099-12-31T23:59:00.000Z",
      usage_limit: 100,
      times_used: 7,
      restricted_to: [PRO_MONTH, PRO_TRIAL],
      customer_eligibility: "first_time",
    });
    expect(await lookupPromo("producthunt", NOW)).toEqual({
      code: "PRODUCTHUNT",
      off: { kind: "percent", percent: 50, capCents: null },
      cycles: 3,
      startsAt: null,
      expiresAt: "2099-12-31T23:59:00.000Z",
      productIds: [PRO_MONTH, PRO_TRIAL],
      customers: "new",
    });
    expect(dodo.callsTo("GET /discounts/code/PRODUCTHUNT")).toHaveLength(1);
  });

  it("is null for a code Dodo doesn't know, or one it says is expired or used up", async () => {
    dodo.discounts.push(
      { code: "OLD", amount: 1000, expires_at: "2020-01-01T00:00:00.000Z" },
      { code: "GONE", amount: 1000, usage_limit: 5, times_used: 5 },
    );
    expect(await lookupPromo("NOPE", NOW)).toBeNull();
    expect(await lookupPromo("OLD", NOW)).toBeNull();
    expect(await lookupPromo("GONE", NOW)).toBeNull();
    expect(warn).not.toHaveBeenCalled();
  });

  it("is null for a code not started yet or only for named customers", async () => {
    dodo.discounts.push(
      { code: "LATER", amount: 1000, starts_at: "2027-01-01T00:00:00.000Z" },
      { code: "VIP", amount: 1000, customer_eligibility: "specific" },
    );
    expect(await lookupPromo("LATER", NOW)).toBeNull();
    expect(await lookupPromo("VIP", NOW)).toBeNull();
  });

  it("reads a flat code's dollars from its USD option, and a percentage's cap", async () => {
    dodo.discounts.push(
      { code: "PLAINFLAT", type: "flat", amount: 1000 },
      {
        code: "FIVEOFF",
        type: "flat",
        amount: 0,
        currency_options: [
          { currency: "EUR", max_amount_possible: 450 },
          { currency: "USD", max_amount_possible: 500 },
        ],
      },
      {
        code: "EUROONLY",
        type: "flat",
        amount: 0,
        currency_options: [{ currency: "EUR", max_amount_possible: 450 }],
      },
      {
        code: "CAPPED",
        type: "percentage",
        amount: 2500,
        currency_options: [{ currency: "USD", max_amount_possible: 1000 }],
      },
    );
    expect((await lookupPromo("PLAINFLAT", NOW))?.off).toEqual({ kind: "amount", cents: 1000 });
    expect((await lookupPromo("FIVEOFF", NOW))?.off).toEqual({ kind: "amount", cents: 500 });
    expect((await lookupPromo("EUROONLY", NOW))?.off).toBeNull();
    expect((await lookupPromo("CAPPED", NOW))?.off).toEqual({
      kind: "percent",
      percent: 25,
      capCents: 1000,
    });
  });

  it("keeps Dodo's answer for 5 minutes, then asks again", async () => {
    dodo.discounts.push({ code: "LAUNCH", amount: 2000 });
    await lookupPromo("LAUNCH", NOW);
    await lookupPromo("launch", NOW + 4 * MINUTE);
    expect(dodo.callsTo("GET /discounts/code/")).toHaveLength(1);
    await lookupPromo("LAUNCH", NOW + 5 * MINUTE);
    expect(dodo.callsTo("GET /discounts/code/")).toHaveLength(2);
  });

  it("keeps an unknown code's answer too, so retries don't reach Dodo", async () => {
    await lookupPromo("NOPE", NOW);
    await lookupPromo("NOPE", NOW + MINUTE);
    expect(dodo.callsTo("GET /discounts/code/")).toHaveLength(1);
  });

  it("drops a remembered code once its expiry passes", async () => {
    // The fake Dodo judges expiry by the real clock, so pin it to NOW or the test starts failing after that date.
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    try {
      dodo.discounts.push({
        code: "SOON",
        amount: 2000,
        expires_at: new Date(NOW + 2 * MINUTE).toISOString(),
      });
      expect(await lookupPromo("SOON", NOW)).not.toBeNull();
      expect(await lookupPromo("SOON", NOW + 3 * MINUTE)).toBeNull();
      expect(dodo.callsTo("GET /discounts/code/")).toHaveLength(1);
    } finally {
      vi.useRealTimers();
    }
  });

  it("is null, with a warning and nothing remembered, when Dodo fails", async () => {
    dodo.discounts.push({ code: "LAUNCH", amount: 2000 });
    dodo.failNext("GET /discounts/code/LAUNCH", 500, 3);
    expect(await lookupPromo("LAUNCH", NOW)).toBeNull();
    expect(warn).toHaveBeenCalled();
    expect(await lookupPromo("LAUNCH", NOW)).not.toBeNull();
  });

  it("asks Dodo nothing for a bad code or without Dodo billing", async () => {
    expect(await lookupPromo("no way", NOW)).toBeNull();
    useEnv({ DODO_API_KEY: undefined });
    dodo.discounts.push({ code: "LAUNCH", amount: 2000 });
    expect(await lookupPromo("LAUNCH", NOW)).toBeNull();
    expect(dodo.calls).toHaveLength(0);
  });
});

describe("getDiscountByCode", () => {
  it("asks for the code itself, escaped", async () => {
    await getDiscountByCode("LAUNCH");
    expect(dodo.calls[0]?.path).toBe("/discounts/code/LAUNCH");
  });

  it("throws on a failure that isn't about the code", async () => {
    dodo.failNext("GET /discounts/code/LAUNCH", 401, 1);
    await expect(getDiscountByCode("LAUNCH")).rejects.toMatchObject({ code: "refused" });
  });
});

describe("promoCovers", () => {
  it("covers every product without a restriction, else only the listed ones", () => {
    expect(promoCovers(promo(), PRO_3MONTH)).toBe(true);
    expect(promoCovers(promo({ productIds: [PRO_MONTH] }), PRO_MONTH)).toBe(true);
    expect(promoCovers(promo({ productIds: [PRO_MONTH] }), PRO_TRIAL)).toBe(false);
  });
});

describe("promoOffer", () => {
  const line = (overrides: Partial<Promo>) => {
    const offer = promoOffer(promo(overrides));
    return offer && promoLine(en, formatFor("en"), offer);
  };

  it("names Pro alone, with no trial note, for an unrestricted code", () => {
    expect(promoOffer(promo())).toEqual({
      code: "LAUNCH",
      off: { kind: "percent", percent: 50, capCents: null },
      cycles: 3,
      interval: "month",
      plans: [{ plan: "pro", interval: null }],
      trial: null,
      expiresAt: null,
      customers: "any",
    });
    useEnv({ DODO_PRO_WEEK_PRODUCT_ID: PRO_WEEK, DODO_PRO_3MONTH_PRODUCT_ID: PRO_3MONTH });
    expect(promoOffer(promo())).toMatchObject({
      interval: null,
      plans: [{ plan: "pro", interval: null }],
    });
  });

  it("names the lengths of the products it is restricted to", () => {
    useEnv({ DODO_PRO_3MONTH_PRODUCT_ID: PRO_3MONTH });
    expect(promoOffer(promo({ productIds: [PRO_MONTH] }))).toMatchObject({
      plans: [{ plan: "pro", interval: "month" }],
      interval: "month",
      trial: "excluded",
    });
    expect(promoOffer(promo({ productIds: [PRO_3MONTH] }))).toMatchObject({
      plans: [{ plan: "pro", interval: "3month" }],
      interval: "3month",
      trial: null,
    });
  });

  it("names a 3-month-only code's length even when it has no end", () => {
    useEnv({ DODO_PRO_3MONTH_PRODUCT_ID: PRO_3MONTH });
    expect(line({ productIds: [PRO_3MONTH], cycles: null })).toBe(
      "Code LAUNCH: 50% off Pro, 3 months on every payment.",
    );
  });

  it("names each length a code covers when it covers 2 of the 3", () => {
    useEnv({ DODO_PRO_WEEK_PRODUCT_ID: PRO_WEEK, DODO_PRO_3MONTH_PRODUCT_ID: PRO_3MONTH });
    expect(promoOffer(promo({ productIds: [PRO_WEEK, PRO_3MONTH] }))).toMatchObject({
      plans: [
        { plan: "pro", interval: "week" },
        { plan: "pro", interval: "3month" },
      ],
      interval: null,
    });
    expect(line({ productIds: [PRO_WEEK, PRO_3MONTH] })).toBe(
      "Code LAUNCH: 50% off Pro, 1 week and Pro, 3 months for your first 3 billing periods.",
    );
  });

  it("says a code only on the trial product comes only with the trial", () => {
    expect(promoOffer(promo({ productIds: [PRO_TRIAL] }))).toMatchObject({
      plans: [{ plan: "pro", interval: null }],
      interval: "month",
      trial: "only",
    });
    expect(line({ productIds: [PRO_TRIAL] })).toBe(
      "Code LAUNCH: 50% off Pro for your first 3 months. Pro only with the $1 trial.",
    );
    useEnv({ DODO_PRO_3MONTH_PRODUCT_ID: PRO_3MONTH });
    expect(line({ productIds: [PRO_TRIAL] })).toBe(
      "Code LAUNCH: 50% off Pro monthly for your first 3 months. Pro monthly only with the $1 trial.",
    );
  });

  it("says nothing about the trial when the code covers both ways to pay Pro monthly", () => {
    expect(promoOffer(promo({ productIds: [PRO_MONTH, PRO_TRIAL] }))?.trial).toBeNull();
  });

  it("is null when the code covers the trial and Pro for 3 months but not paid Pro monthly", () => {
    useEnv({ DODO_PRO_3MONTH_PRODUCT_ID: PRO_3MONTH });
    expect(promoOffer(promo({ productIds: [PRO_TRIAL, PRO_3MONTH] }))).toBeNull();
  });

  it("says nothing about the trial when none is on sale", () => {
    useEnv({ DODO_PRO_TRIAL_PRODUCT_ID: undefined });
    expect(promoOffer(promo())?.trial).toBeNull();
    expect(promoOffer(promo({ productIds: [PRO_MONTH] }))?.trial).toBeNull();
  });

  it("is null when the code covers nothing on sale, or its saving can't be put in dollars", () => {
    expect(promoOffer(promo({ productIds: [dodoId("pdt", "elsewhere")] }))).toBeNull();
    expect(promoOffer(promo({ off: null }))).toBeNull();
  });
});

describe("createCheckout with a launch code", () => {
  const checkout = (promoCode?: string) =>
    createCheckout({
      userId: "u1",
      email: "ada@example.com",
      customerId: null,
      productId: PRO_TRIAL,
      plan: "pro",
      interval: "month",
      trial: true,
      ...(promoCode === undefined ? {} : { promoCode }),
    });
  const body = () => dodo.checkouts[0]!.body;

  it("applies the code up front and names it in the metadata, with the code box still off", async () => {
    await checkout("LAUNCH");
    expect(body().discount_codes).toEqual(["LAUNCH"]);
    expect(body().discount_code).toBeUndefined();
    expect(body().metadata).toMatchObject({ promo: "LAUNCH", trial: "true" });
    expect(body().feature_flags).toMatchObject({ allow_discount_code: false });
  });

  it("sends no code when none was given, or one that isn't a code", async () => {
    await checkout();
    await checkout("not a code");
    for (const sent of dodo.checkouts) {
      expect(sent.body).not.toHaveProperty("discount_codes");
      expect(sent.body.metadata).not.toHaveProperty("promo");
    }
  });
});
