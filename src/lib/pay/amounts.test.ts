import { describe, expect, it } from "vitest";
import {
  PAY_AMOUNTS,
  amountAnswer,
  nearbyAmounts,
  monthlyAmountsFor,
  payAmountBySlug,
  payAmountPath,
  payAmountsFor,
} from "./amounts";

describe("pay amount pages", () => {
  it("covers hourly and yearly amounts with unique slugs", () => {
    const slugs = PAY_AMOUNTS.map((item) => item.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    expect(slugs).toContain("25-an-hour");
    expect(slugs).toContain("60000-a-year");
    expect(slugs).toContain("300000-a-year");
    expect(payAmountPath("25-an-hour")).toBe("/salary-to-hourly-calculator/25-an-hour");
  });

  it("answers the question each page asks", () => {
    expect(amountAnswer(payAmountBySlug("25-an-hour")!)).toBe(52_000);
    expect(amountAnswer(payAmountBySlug("60000-a-year")!)).toBeCloseTo(28.846, 2);
  });

  it("links to neighbours in the same list only", () => {
    const near = nearbyAmounts(payAmountBySlug("7-an-hour")!);
    expect(near.map((item) => item.slug)).toEqual(["8-an-hour", "9-an-hour", "10-an-hour"]);
    expect(
      nearbyAmounts(payAmountBySlug("60000-a-year")!).every((item) => item.period === "year"),
    ).toBe(true);
  });

  it("adds a month's pay where the language is paid by the month, in its own language alone", () => {
    const brazil = monthlyAmountsFor("pt-BR").map((item) => item.amount);
    expect(brazil[0]).toBe(1_500);
    expect(brazil).toContain(1_621);
    expect(brazil.at(-1)).toBe(20_000);
    expect(brazil).toEqual([...brazil].sort((a, b) => a - b));
    expect(monthlyAmountsFor("en")).toEqual([]);
    expect(monthlyAmountsFor("es")).toEqual([]);
    expect(monthlyAmountsFor("de").length).toBeGreaterThan(40);
    expect(payAmountBySlug("3000-a-month")).toBeUndefined();
    expect(payAmountBySlug("3000-a-month", "pt-BR")).toEqual({
      slug: "3000-a-month",
      amount: 3_000,
      period: "month",
    });
    expect(payAmountsFor("pt-BR").length).toBe(PAY_AMOUNTS.length + brazil.length);
    expect(
      nearbyAmounts(payAmountBySlug("1621-a-month", "pt-BR")!, 1, "pt-BR").map((item) => item.slug),
    ).toEqual(["1600-a-month", "1700-a-month"]);
  });
});
