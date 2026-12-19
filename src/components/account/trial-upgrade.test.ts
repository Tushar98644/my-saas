import { describe, expect, it } from "vitest";
import { PRICES_USD, PRO_TRIAL } from "@/config/plans";
import { formatFor } from "@/i18n/intl";
import EN_UPGRADE from "@/i18n/messages/en/upgrade";
import { trialUpgradeButton, trialUpgradeCopy } from "./trial-upgrade";

const {
  charge: trialUpgradeCharge,
  notice: trialUpgradeNotice,
  paymentIssue: PAYMENT_ISSUE_NOTICE,
  resumeFirstNotice,
} = trialUpgradeCopy(EN_UPGRADE.trial, formatFor("en"));

const usd = (amount: number) => `$${amount}`;

describe("trial upgrade copy", () => {
  it("says the full price is charged now to the card on file, with the trial fee not taken off", () => {
    expect(trialUpgradeCharge("pro", "month")).toBe(
      `You pay ${usd(PRICES_USD.pro.month)} (plus any tax) right away, charged to your card on file. The ${usd(PRO_TRIAL.priceUsd)} trial charge isn't taken off.`,
    );
    expect(trialUpgradeCharge("pro", "3month")).toContain(
      `You pay ${usd(PRICES_USD.pro["3month"])} (plus any tax) right away`,
    );
  });

  it("says the plan starts now and the trial ends, before the charge", () => {
    expect(trialUpgradeNotice("pro", "month")).toBe(
      `Pro starts now and your Pro trial ends. ${trialUpgradeCharge("pro", "month")}`,
    );
  });

  it("puts the amount on the button", () => {
    expect(trialUpgradeButton("pro", "month")).toBe(
      `Pay ${usd(PRICES_USD.pro.month)} and start Pro`,
    );
    expect(trialUpgradeButton("pro", "3month")).toBe(
      `Pay ${usd(PRICES_USD.pro["3month"])} and start Pro`,
    );
  });

  it("never promises money back or calls the trial free", () => {
    for (const line of [trialUpgradeCharge("pro", "month"), trialUpgradeNotice("pro", "3month")]) {
      expect(line).not.toMatch(/refund|credit|free|difference/i);
    }
  });
});

describe("copy when the plan can't change in place", () => {
  it("asks to resume a trial or plan that's set to end, in Manage billing", () => {
    expect(resumeFirstNotice("pro", true)).toBe(
      "Your trial is set to end. Resume it in Manage billing, then start Pro.",
    );
    expect(resumeFirstNotice("pro", false)).toBe(
      "Your plan is set to end. Resume it in Manage billing to change plans.",
    );
  });

  it("never promises a charge or a refund", () => {
    for (const line of [
      PAYMENT_ISSUE_NOTICE,
      resumeFirstNotice("pro", true),
      resumeFirstNotice("pro", false),
    ]) {
      expect(line).toContain("Manage billing");
      expect(line).not.toMatch(/\$|pay |charge|refund|right away/i);
    }
  });
});
