import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { asInterval, BILLING_INTERVALS } from "@/config/plans";
import { resetEnvForTests } from "@/lib/env";
import {
  billingOffer,
  offeredIntervals,
  paidProductIds,
  planForProduct,
  productId,
  trialOffered,
  trialProductId,
} from "./intervals";
import { trialSwitch } from "@/features/billing/lib/intervals";

// These tests cover the $1 trial, which is switched off on the site.
beforeEach(() => {
  trialSwitch.on = true;
});
afterEach(() => {
  trialSwitch.on = false;
});

function useEnv(values: Record<string, string | undefined>) {
  for (const [name, value] of Object.entries(values)) vi.stubEnv(name, value);
  resetEnvForTests();
}

const LIVE = {
  DODO_API_KEY: "dodo_test_apikey",
  DODO_WEBHOOK_SECRET: "whsec_dGVzdA==",
  BILLING_SIGNING_SECRET: "billing_signing_secret_for_tests",
};

const NONE = {
  DODO_API_KEY: undefined,
  DODO_WEBHOOK_SECRET: undefined,
  DODO_ENVIRONMENT: undefined,
  BILLING_SIGNING_SECRET: undefined,
  DODO_PRO_WEEK_PRODUCT_ID: undefined,
  DODO_PRO_2WEEK_PRODUCT_ID: undefined,
  DODO_PRO_MONTH_PRODUCT_ID: undefined,
  DODO_PRO_3MONTH_PRODUCT_ID: "",
  DODO_PRO_MONTHLY_PRODUCT_ID: undefined,
  DODO_PRO_YEARLY_PRODUCT_ID: undefined,
  DODO_MAX_MONTHLY_PRODUCT_ID: undefined,
  DODO_MAX_YEARLY_PRODUCT_ID: undefined,
  DODO_PRO_TRIAL_PRODUCT_ID: undefined,
};

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllEnvs();
  resetEnvForTests();
});

describe("billing intervals", () => {
  it("offers no trial while the switch is off, even with its product set", () => {
    trialSwitch.on = false;
    useEnv({
      ...NONE,
      ...LIVE,
      DODO_PRO_MONTH_PRODUCT_ID: "pdt_month",
      DODO_PRO_TRIAL_PRODUCT_ID: "pdt_trial",
    });
    expect(trialOffered()).toBe(false);
    useEnv(NONE);
    expect(trialOffered()).toBe(false);
  });

  it("in development without payment keys, offers every length (mock checkout)", () => {
    useEnv(NONE);
    expect(billingOffer()).toEqual({ pro: ["week", "month", "3month"] });
    expect(BILLING_INTERVALS).toEqual(["week", "month", "3month"]);
    expect(paidProductIds()).toEqual([]);
  });

  it("with real checkout, offers Pro by the month alone until more products are set", () => {
    useEnv({ ...NONE, ...LIVE, DODO_PRO_MONTH_PRODUCT_ID: "pdt_month" });
    expect(offeredIntervals("pro")).toEqual(["month"]);
    expect(billingOffer()).toEqual({ pro: ["month"] });
    expect(paidProductIds()).toEqual(["pdt_month"]);
  });

  it("adds 1 week and 3 months once their products are set", () => {
    useEnv({
      ...NONE,
      ...LIVE,
      DODO_PRO_MONTH_PRODUCT_ID: "pdt_month",
      DODO_PRO_3MONTH_PRODUCT_ID: "pdt_3month",
    });
    expect(offeredIntervals()).toEqual(["month", "3month"]);
    expect(productId("pro", "3month")).toBe("pdt_3month");

    useEnv({ DODO_PRO_WEEK_PRODUCT_ID: "pdt_week" });
    expect(offeredIntervals()).toEqual(["week", "month", "3month"]);
    expect(paidProductIds()).toEqual(["pdt_week", "pdt_month", "pdt_3month"]);

    useEnv({ DODO_PRO_3MONTH_PRODUCT_ID: undefined, DODO_PRO_WEEK_PRODUCT_ID: undefined });
    expect(offeredIntervals()).toEqual(["month"]);
  });

  it("maps every product to exactly one plan and length", () => {
    useEnv({
      ...NONE,
      ...LIVE,
      DODO_PRO_WEEK_PRODUCT_ID: "pdt_pro_week",
      DODO_PRO_MONTH_PRODUCT_ID: "pdt_pro_month",
      DODO_PRO_3MONTH_PRODUCT_ID: "pdt_pro_3month",
    });
    expect(paidProductIds().map((id) => [id, planForProduct(id)])).toEqual([
      ["pdt_pro_week", { plan: "pro", interval: "week" }],
      ["pdt_pro_month", { plan: "pro", interval: "month" }],
      ["pdt_pro_3month", { plan: "pro", interval: "3month" }],
    ]);
    expect(planForProduct("pdt_someone_else")).toBeNull();
    expect(planForProduct(null)).toBeNull();
    expect(planForProduct("")).toBeNull();
  });

  it("reads a subscription on the old 2-week product as Pro for 1 week, and never sells it", () => {
    useEnv({
      ...NONE,
      ...LIVE,
      DODO_PRO_MONTH_PRODUCT_ID: "pdt_month",
      DODO_PRO_2WEEK_PRODUCT_ID: "pdt_old_2week",
    });
    expect(planForProduct("pdt_old_2week")).toEqual({ plan: "pro", interval: "week" });
    expect(offeredIntervals()).toEqual(["month"]);
    expect(asInterval("2week")).toBe("week");
  });

  it("reads the old Pro and Max products as Pro: monthly ones by the month, yearly ones as 3 months", () => {
    useEnv({
      ...NONE,
      ...LIVE,
      DODO_PRO_MONTH_PRODUCT_ID: "pdt_pro_month",
      DODO_PRO_MONTHLY_PRODUCT_ID: "pdt_old_pro_month",
      DODO_PRO_YEARLY_PRODUCT_ID: "pdt_old_pro_year",
      DODO_MAX_MONTHLY_PRODUCT_ID: "pdt_old_max_month",
      DODO_MAX_YEARLY_PRODUCT_ID: "pdt_old_max_year",
    });
    expect(paidProductIds().map((id) => [id, planForProduct(id)])).toEqual([
      ["pdt_pro_month", { plan: "pro", interval: "month" }],
      ["pdt_old_pro_month", { plan: "pro", interval: "month" }],
      ["pdt_old_pro_year", { plan: "pro", interval: "3month" }],
      ["pdt_old_max_month", { plan: "pro", interval: "month" }],
      ["pdt_old_max_year", { plan: "pro", interval: "3month" }],
    ]);
    // Old products are read, never sold.
    expect(billingOffer()).toEqual({ pro: ["month"] });
    expect(productId("pro", "month")).toBe("pdt_pro_month");
  });

  it("offers the trial only once its product is set, and maps it to Pro monthly", () => {
    useEnv({ ...NONE, ...LIVE, DODO_PRO_MONTH_PRODUCT_ID: "pdt_pro_month" });
    expect(trialOffered()).toBe(false);
    useEnv({ DODO_PRO_TRIAL_PRODUCT_ID: "pdt_pro_trial" });
    expect(trialOffered()).toBe(true);
    expect(trialProductId()).toBe("pdt_pro_trial");
    expect(planForProduct("pdt_pro_trial")).toEqual({ plan: "pro", interval: "month" });
    expect(paidProductIds()).toEqual(["pdt_pro_month", "pdt_pro_trial"]);
    expect(billingOffer()).toEqual({ pro: ["month"] });
  });

  it("offers no trial while payments are switched off in production", () => {
    useEnv({ ...NONE, NODE_ENV: "production", DODO_PRO_TRIAL_PRODUCT_ID: "pdt_pro_trial" });
    expect(trialOffered()).toBe(false);
  });

  it("offers no trial, and only Pro monthly, when the key belongs to the other Dodo mode in production", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    useEnv({
      ...NONE,
      ...LIVE,
      NODE_ENV: "production",
      DODO_ENVIRONMENT: "live",
      DODO_PRO_MONTH_PRODUCT_ID: "pdt_pro_month",
      DODO_PRO_TRIAL_PRODUCT_ID: "pdt_pro_trial",
    });
    expect(trialOffered()).toBe(false);
    expect(billingOffer()).toEqual({ pro: ["month"] });
  });

  it("offers the trial in mock checkout, with no products at all", () => {
    useEnv(NONE);
    expect(trialOffered()).toBe(true);
  });
});
