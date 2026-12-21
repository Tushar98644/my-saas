import { describe, expect, it } from "vitest";
import { cltHour, cltMonth, cltWeekOn } from "./clt";

describe("Brazil's CLT hourly pay", () => {
  it("moves to 42 hours on 16/12/2026 and 40 on 16/12/2027, in Brasília's calendar", () => {
    expect(cltWeekOn(new Date("2026-12-15T12:00:00Z")).divisor).toBe(220);
    // 23:30 on the 15th in Brasília is already the 16th in UTC.
    expect(cltWeekOn(new Date("2026-12-16T02:30:00Z")).divisor).toBe(220);
    expect(cltWeekOn(new Date("2026-12-16T03:00:00Z")).divisor).toBe(210);
    expect(cltWeekOn(new Date("2027-12-15T12:00:00Z")).hours).toBe(42);
    expect(cltWeekOn(new Date("2027-12-16T12:00:00Z"))).toMatchObject({ hours: 40, divisor: 200 });
  });

  it("divides a month by the divisor and multiplies an hour by it", () => {
    expect(cltHour(3_000, 220)).toBeCloseTo(13.636, 3);
    expect(cltHour(3_000, 210)).toBeCloseTo(14.286, 3);
    expect(cltHour(3_000, 200)).toBe(15);
    expect(cltMonth(25, 210)).toBe(5_250);
  });
});
