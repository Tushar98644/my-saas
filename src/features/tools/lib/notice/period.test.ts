import { describe, expect, it } from "vitest";
import { noticeEnd, parseDay } from "./period";

const day = (value: string) => parseDay(value)!;

describe("noticeEnd", () => {
  it("adds calendar days and counts weekdays", () => {
    const result = noticeEnd(day("2026-12-07"), 14, "days");
    expect(result.lastDay).toEqual(day("2026-12-21"));
    expect(result.calendarDays).toBe(14);
    expect(result.workingDays).toBe(10);
  });

  it("ends a day earlier when the day notice is given counts as day 1", () => {
    expect(noticeEnd(day("2026-12-01"), 30, "days", true).lastDay).toEqual(day("2026-12-30"));
    expect(noticeEnd(day("2026-12-01"), 30, "days").lastDay).toEqual(day("2026-12-31"));
  });

  it("keeps the date for months, or the month's last day", () => {
    expect(noticeEnd(day("2026-01-31"), 1, "months").lastDay).toEqual(day("2026-02-28"));
    expect(noticeEnd(day("2026-11-15"), 3, "months").lastDay).toEqual(day("2027-02-15"));
    expect(noticeEnd(day("2026-12-05"), 2, "weeks").lastDay).toEqual(day("2026-12-19"));
  });
});
