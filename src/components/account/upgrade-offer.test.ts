import { describe, expect, it } from "vitest";
import { afterUpgradeSignIn, upgradeOffer, type Offer } from "./upgrade-offer";

const ALL: Offer = { pro: ["2week", "month", "3month"] };

const plans = (offer: ReturnType<typeof upgradeOffer>) => offer.cards.map((card) => card.plan);

describe("upgradeOffer", () => {
  it("shows Free the Pro card, carrying the trial on monthly, with every length on sale", () => {
    const offer = upgradeOffer({ current: "free", offer: ALL, picked: "month", trial: true });
    expect(plans(offer)).toEqual(["pro"]);
    expect(offer.cards[0]).toEqual({
      plan: "pro",
      current: false,
      popular: false,
      interval: "month",
      trial: true,
      endsTrial: false,
    });
    expect(offer.intervals).toEqual(["2week", "month", "3month"]);
  });

  it("prices the card for the picked option; the trial is monthly only", () => {
    for (const picked of ["2week", "3month"] as const) {
      const offer = upgradeOffer({ current: "free", offer: ALL, picked, trial: true });
      expect(offer.interval).toBe(picked);
      expect(offer.cards.map((card) => [card.plan, card.interval, card.trial])).toEqual([
        ["pro", picked, false],
      ]);
    }
    const used = upgradeOffer({ current: "free", offer: ALL, picked: "month", trial: false });
    expect(used.cards[0]?.trial).toBe(false);
  });

  it("has nothing to sell Pro, paying or on the trial", () => {
    for (const currentInterval of ["2week", "month", "3month"] as const) {
      expect(
        upgradeOffer({ current: "pro", offer: ALL, picked: "month", trial: false, currentInterval })
          .cards,
      ).toEqual([]);
    }
    expect(
      upgradeOffer({ current: "pro", offer: ALL, picked: "month", trial: false, onTrial: true })
        .cards,
    ).toEqual([]);
  });

  it("offers only billing options on sale, and monthly when the pick isn't sold", () => {
    const offer: Offer = { pro: ["month", "3month"] };
    expect(
      upgradeOffer({ current: "free", offer, picked: "month", trial: false }).intervals,
    ).toEqual(["month", "3month"]);
    const twoWeeks = upgradeOffer({ current: "free", offer, picked: "2week", trial: false });
    expect(twoWeeks.interval).toBe("month");
    expect(twoWeeks.cards.map((card) => [card.plan, card.interval])).toEqual([["pro", "month"]]);
  });

  it("has nothing for Free while Pro isn't on sale", () => {
    expect(
      upgradeOffer({ current: "free", offer: { pro: [] }, picked: "month", trial: false }).cards,
    ).toEqual([]);
  });
});

describe("afterUpgradeSignIn", () => {
  it("sends only a Free account straight to checkout, where Dodo's page confirms the charge", () => {
    expect(afterUpgradeSignIn("free", "pro")).toBe("checkout");
  });

  it("says already when the account has the plan, or nothing was picked", () => {
    expect(afterUpgradeSignIn("pro", "pro")).toBe("already");
    expect(afterUpgradeSignIn("free", null)).toBe("already");
  });
});
