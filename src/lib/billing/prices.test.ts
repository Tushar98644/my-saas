import { describe, expect, it } from "vitest";
import { BILLING_INTERVALS, PAID_PLANS, PRICES_USD, PRO_FROM_USD } from "@/config/plans";
import {
  endsTrialSentence,
  perMonth,
  perMonthUsd,
  perWeekUsd,
  planPriceLabel,
  priceSentence,
  proFromPrice,
  threeMonthSavingsUsd,
  trialHeadline,
  trialOffer,
  trialSentence,
} from "./prices";

describe("plan prices", () => {
  it("are the owner's numbers", () => {
    expect(PAID_PLANS).toEqual(["pro"]);
    expect(PRICES_USD).toEqual({ pro: { "2week": 12, month: 20, "3month": 40 } });
    expect(PRO_FROM_USD).toBe(12);
    expect(proFromPrice()).toBe("$12");
  });

  it("writes each length from the config", () => {
    expect(BILLING_INTERVALS.map((interval) => planPriceLabel("pro", interval))).toEqual([
      "$12/2 weeks",
      "$20/month",
      "$40/3 months",
    ]);
  });

  it("states the 3-month saving it really gives, and the price per month", () => {
    expect(threeMonthSavingsUsd("pro")).toBe(20);
    expect(perMonthUsd("pro")).toBe(13.33);
    expect(perWeekUsd("pro", "2week")).toBe(6);
    expect(perWeekUsd("pro", "month")).toBe(4.62);
    expect(perWeekUsd("pro", "3month")).toBe(3.08);
    expect(perMonth("pro")).toBe("$13.33");
    expect(priceSentence("pro", "3month")).toBe(
      "$40 every 3 months, about $13.33 a month. $20 less than paying monthly.",
    );
    expect(priceSentence("pro", "month")).toBe("$20 a month. Cancel anytime.");
    expect(priceSentence("pro", "2week")).toBe("$12 every 2 weeks. Cancel anytime.");
  });
});

describe("trial wording", () => {
  it("says what buying Pro on the Pro trial does, priced for the picked length", () => {
    expect(endsTrialSentence("pro", "month")).toBe(
      "Ends your Pro trial today and starts Pro at $20/month.",
    );
    expect(endsTrialSentence("pro", "3month")).toBe(
      "Ends your Pro trial today and starts Pro at $40/3 months.",
    );
  });

  it("offers the trial as the way to start Pro, never as another free plan", () => {
    expect(trialOffer()).toBe("Pro for 7 days");
    expect(trialHeadline()).toBe("Try Pro for 7 days");
    expect(trialSentence()).toBe(
      "$1 for 7 days, then $20 a month. Cancel anytime before the trial ends.",
    );
    for (const line of [trialHeadline(), trialSentence(), endsTrialSentence("pro", "month")]) {
      expect(line).not.toMatch(/free/i);
    }
  });
});
