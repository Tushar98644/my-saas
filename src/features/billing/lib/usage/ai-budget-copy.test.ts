import { describe, expect, it } from "vitest";
import { budgetReachedText } from "./ai-budget-copy";

const MONTHLY = { kind: "month", resetsAt: Date.UTC(2026, 11, 4, 9, 30), renews: true } as const;
const YEARLY = { kind: "month", resetsAt: Date.UTC(2026, 11, 4, 9, 30), renews: false } as const;
const TRIAL = { kind: "trial", resetsAt: Date.UTC(2026, 10, 14, 12) } as const;

describe("AI budget copy", () => {
  it("says when a used-up budget resets", () => {
    expect(budgetReachedText(MONTHLY, "UTC")).toBe(
      "You've used this month's AI budget. It resets on Dec 4.",
    );
    expect(budgetReachedText(YEARLY, "UTC")).toBe(
      "You've used this month's AI budget. It resets on Dec 4.",
    );
    expect(budgetReachedText(null)).toBe(
      "You've used this month's AI budget. It resets when your plan renews.",
    );
  });

  it("tells a trial when its full allowance starts", () => {
    expect(budgetReachedText(TRIAL, "UTC")).toBe(
      "You've used this trial's AI budget. Your full allowance starts on Nov 14.",
    );
  });
});
