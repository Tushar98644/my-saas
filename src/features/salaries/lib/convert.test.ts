import { describe, expect, it } from "vitest";
import { DEFAULT_SCHEDULE, payIn, validSchedule } from "./convert";

describe("payIn", () => {
  it("turns a $52,000 salary into $25 an hour on a 40-hour, 52-week year", () => {
    const pay = payIn(52_000, "year");
    expect(pay.hour).toBe(25);
    expect(pay.day).toBe(200);
    expect(pay.week).toBe(1000);
    expect(pay.biweek).toBe(2000);
    expect(pay.month).toBeCloseTo(4333.33, 2);
  });

  it("turns an hourly rate back into a salary", () => {
    expect(payIn(30, "hour").year).toBe(62_400);
  });

  it("follows the schedule: fewer weeks and hours raise the hourly rate", () => {
    const pay = payIn(50_000, "year", { hoursPerWeek: 37.5, daysPerWeek: 5, weeksPerYear: 50 });
    expect(pay.hour).toBeCloseTo(26.67, 2);
    expect(pay.week).toBe(1000);
  });

  it("round-trips every period", () => {
    const pay = payIn(4200, "month");
    for (const [period, value] of Object.entries(pay)) {
      expect(payIn(value, period as keyof typeof pay).month).toBeCloseTo(4200, 6);
    }
  });
});

describe("validSchedule", () => {
  it("accepts the default and rejects out-of-range values", () => {
    expect(validSchedule(DEFAULT_SCHEDULE)).toBe(true);
    expect(validSchedule({ ...DEFAULT_SCHEDULE, hoursPerWeek: 0 })).toBe(false);
    expect(validSchedule({ ...DEFAULT_SCHEDULE, weeksPerYear: 53 })).toBe(false);
    expect(validSchedule({ ...DEFAULT_SCHEDULE, daysPerWeek: Number.NaN })).toBe(false);
  });
});
