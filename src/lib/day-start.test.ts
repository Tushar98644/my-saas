import { describe, expect, it } from "vitest";
import { dayIn, knownTimeZone, startOfDay } from "./day-start";

describe("day start", () => {
  it("starts each day at local midnight, clock changes included", () => {
    expect(startOfDay("2026-11-16", "Asia/Kolkata")).toBe(Date.UTC(2026, 10, 15, 18, 30));
    expect(startOfDay("2026-11-16", "America/New_York")).toBe(Date.UTC(2026, 10, 16, 5));
    // New York moves its clocks on Sunday Nov 1, 2026.
    expect(startOfDay("2026-11-01", "America/New_York")).toBe(Date.UTC(2026, 10, 1, 4));
    expect(startOfDay("2026-11-02", "America/New_York")).toBe(Date.UTC(2026, 10, 2, 5));
    expect(dayIn(Date.UTC(2026, 10, 2, 5) - 1, "America/New_York")).toBe("2026-11-01");
  });

  it("falls back to UTC for a missing or unknown time zone", () => {
    expect(knownTimeZone("Asia/Kolkata")).toBe("Asia/Kolkata");
    expect(knownTimeZone("Mars/Olympus")).toBe("UTC");
    expect(knownTimeZone(undefined)).toBe("UTC");
  });
});
