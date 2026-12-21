import { describe, expect, it } from "vitest";
import { EN, FORMAT_EN } from "./messages-testing";
import { trialLeft } from "./plan-slip";

const NOW = Date.UTC(2026, 10, 21, 12);
const DAY = 24 * 60 * 60 * 1000;

describe("trialLeft", () => {
  it("counts the trial's days left, rounding a part day up", () => {
    const trial = (left: number) =>
      trialLeft({ plan: "pro", trialEndsAt: NOW + left }, NOW, EN.dashboard.plan, FORMAT_EN);
    expect(trial(3 * DAY)).toBe("3 days left");
    expect(trial(DAY + 1)).toBe("2 days left");
    expect(trial(5 * 60 * 1000)).toBe("1 day left");
    expect(trial(-1000)).toBe("Trial ends today");
  });

  it("says nothing without a trial, or before the page has its clock", () => {
    const at = (user: Parameters<typeof trialLeft>[0], now: number) =>
      trialLeft(user, now, EN.dashboard.plan, FORMAT_EN);
    expect(at({ plan: "pro", trialEndsAt: null }, NOW)).toBeNull();
    expect(at({ plan: "free" }, NOW)).toBeNull();
    expect(at({ plan: "pro", trialEndsAt: NOW + DAY }, 0)).toBeNull();
  });
});
