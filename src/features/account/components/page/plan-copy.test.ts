import { describe, expect, it } from "vitest";
import type { Me } from "@/features/account/components/use-me";
import { formatFor } from "@/i18n/intl";
import en from "@/i18n/messages/en";
import { loadMessages } from "@/i18n/messages";
import { longerOffer, nextStep, planPill, priceParts, type PlanView } from "./plan-copy";

const NOV_23 = Date.UTC(2026, 10, 23, 12);
const EN = formatFor("en");
const W = en.account.plan;
const OFFER: Me["billing"]["offer"] = { pro: ["week", "month", "3month"] };

const paid: PlanView = {
  kind: "paid",
  plan: "pro",
  interval: "month",
  renewsAt: NOV_23,
  endsAt: NOV_23,
  ending: false,
};
const trial: PlanView = {
  kind: "trial",
  plan: "pro",
  interval: "month",
  endsAt: NOV_23,
  ending: false,
};

describe("the plan card's words in English", () => {
  it("reads as it always has", () => {
    expect(nextStep(W, EN, paid)).toBe(
      "Your plan renews on Nov 23 at $20 a month. Cancel anytime before then.",
    );
    expect(nextStep(W, EN, trial)).toBe(
      "You paid $1 for the trial. On Nov 23 Pro starts at $20 a month. We remind you the day before.",
    );
    expect(nextStep(W, EN, { ...paid, ending: true })).toBe(
      "Your plan ends on Nov 23, and your account moves to Free then. You won't be charged again.",
    );
    expect(planPill(W, EN, trial, NOV_23 - 3 * 86_400_000)).toEqual({
      label: "Trial · 3 days left",
      tone: "live",
    });
    expect(priceParts(W, EN, paid)).toEqual({
      amount: "$20",
      per: "/month",
      note: "renews Nov 23",
    });
    expect(longerOffer(W, EN, paid, OFFER)).toEqual({
      line: "Pay every 3 months instead: $40, $20 less than paying monthly.",
      how: "A plan can't change length partway through. Cancel before Nov 23, then pick 3 months on the pricing page once your current period ends.",
    });
    expect(longerOffer(W, EN, { ...paid, interval: "3month" }, OFFER)).toBeNull();
    expect(longerOffer(W, EN, paid, { pro: ["month"] })).toBeNull();
  });

  it("offers the trial in one short line, and names Free's allowance without it", () => {
    // The usage card under it shows Free's counts, so with a trial on offer the line is the trial alone.
    expect(nextStep(W, EN, { kind: "free", trialOffered: true })).toBe(
      "Try Pro: $1 for 7 days, then $20 a month.",
    );
    expect(nextStep(W, EN, { kind: "free", trialOffered: false })).toMatch(
      /^Free has \d+ line fixes and \d+ tailored versions a month\.$/,
    );
  });
});

describe("the plan card's words in German", () => {
  it("writes dates and USD prices the German way", async () => {
    const { plan } = await loadMessages("de", "account");
    const de = formatFor("de");
    const spaced = (text: string | undefined) => text?.replace(/\u00a0/g, " ");
    expect(spaced(nextStep(plan, de, paid))).toBe(
      "Dein Tarif verlängert sich am 23. Nov. für 20 $ pro Monat. Du kannst bis dahin jederzeit kündigen.",
    );
    const parts = priceParts(plan, de, paid);
    expect([spaced(parts?.amount), parts?.per, parts?.note]).toEqual([
      "20 $",
      "/Monat",
      "verlängert sich am 23. Nov.",
    ]);
  });
});
