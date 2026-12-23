import { describe, expect, it } from "vitest";
import { BILLING_INTERVALS, PAID_PLANS, PRICES_USD, PRO_FROM_USD } from "@/config/plans";
import {
  perDayUsd,
  perMonth,
  perMonthUsd,
  planPriceLabel,
  priceSentence,
  proFromPrice,
  threeMonthSavingsUsd,
} from "./prices";

describe("plan prices", () => {
  it("are the owner's numbers", () => {
    expect(PAID_PLANS).toEqual(["pro"]);
    expect(PRICES_USD).toEqual({ pro: { week: 6, month: 20, "3month": 40 } });
    expect(PRO_FROM_USD).toBe(6);
    expect(proFromPrice()).toBe("$6");
  });

  it("writes each length from the config", () => {
    expect(BILLING_INTERVALS.map((interval) => planPriceLabel("pro", interval))).toEqual([
      "$6/week",
      "$20/month",
      "$40/3 months",
    ]);
  });

  it("states the 3-month saving it really gives, and the price per month", () => {
    expect(threeMonthSavingsUsd("pro")).toBe(20);
    expect(perMonthUsd("pro")).toBe(13.33);
    expect(perDayUsd("pro", "week")).toBe(0.86);
    expect(perDayUsd("pro", "month")).toBe(0.66);
    expect(perDayUsd("pro", "3month")).toBe(0.44);
    expect(perMonth("pro")).toBe("$13.33");
    expect(priceSentence("pro", "3month")).toBe(
      "$40 every 3 months, about $13.33 a month. $20 less than paying monthly.",
    );
    expect(priceSentence("pro", "month")).toBe("$20 a month. Cancel anytime.");
    expect(priceSentence("pro", "week")).toBe("$6 a week. Cancel anytime.");
  });
});
