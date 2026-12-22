import { describe, expect, it } from "vitest";
import { formatFor } from "@/i18n/intl";
import { moneyText, payText, shortDay } from "./format";

const money = (min: number, max: number, currency = "EUR") => moneyText({ min, max, currency });

describe("pay in a row", () => {
  it("keeps one decimal under ten thousand, so a range never reads as one number twice", () => {
    expect(money(2_700, 3_000)).toBe("€2.7k–3k");
    expect(money(9_960, 9_960)).toBe("€10k");
    expect(money(120_100, 120_400, "USD")).toBe("$120k");
    expect(money(18, 25.5, "USD")).toBe("$18–25.5");
  });

  it("counts in millions from one million", () => {
    expect(money(5_000_000, 12_000_000, "JPY")).toBe("¥5M–12M");
    expect(money(999_600, 1_500_000, "INR")).toBe("₹1M–1.5M");
    expect(money(850_000, 999_000, "SEK")).toBe("SEK 850k–999k");
  });

  it("says what the pay is for, except for a year", () => {
    const pay = { min: 200, max: 200, currency: "USD" };
    expect(payText({ ...pay, period: "day" })).toBe("$200 a day");
    expect(payText({ ...pay, period: "week" })).toBe("$200 a week");
    expect(payText({ ...pay, period: "year" })).toBe("$200");
  });
});

describe("the day a job was posted", () => {
  it("names the year only when it isn't this one", () => {
    const now = Date.parse("2026-12-22T00:00:00Z");
    const day = (iso: string) => shortDay(formatFor("en"), Date.parse(iso), now);
    expect(day("2026-07-02T10:00:00Z")).toBe("Jul 2");
    expect(day("2023-07-02T10:00:00Z")).toBe("Jul 2, 2023");
  });
});
