import { describe, expect, it, vi } from "vitest";
import {
  PAY_AMOUNTS,
  amountAnswer,
  commonAmounts,
  otherWayAmount,
  nearbyAmounts,
  monthlyAmountsFor,
  payAmountBySlug,
  payAmountPath,
  payAmountsFor,
} from "./amounts";

// Every company and amount has its page here (kept.test.ts checks the real list).
vi.mock("@/lib/pay/kept-amounts", () => ({ keptAmount: () => true }));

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
    const france = monthlyAmountsFor("fr").map((item) => item.amount);
    expect(france).toEqual([...france].sort((a, b) => a - b));
    expect(france).toContain(2_150);
    expect(france).not.toContain(1_750);
    expect(france).not.toContain(3_050);
    expect(
      nearbyAmounts(payAmountBySlug("2200-a-month", "fr")!, 1, "fr").map((item) => item.slug),
    ).toEqual(["2150-a-month", "2250-a-month"]);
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

describe("links between English pay amount pages", () => {
  const slugs = (items: readonly { slug: string }[]) => items.map((item) => item.slug);

  it("links an hour's pay to its year and back, or to the nearest page", () => {
    expect(otherWayAmount(payAmountBySlug("25-an-hour")!)?.slug).toBe("52000-a-year");
    expect(otherWayAmount(payAmountBySlug("52000-a-year")!)?.slug).toBe("25-an-hour");
    // $60,000 a year is $28.85 an hour.
    expect(otherWayAmount(payAmountBySlug("60000-a-year")!)?.slug).toBe("29-an-hour");
    // $100 an hour is $208,000 a year; the yearly pages run in 5,000s there.
    expect(otherWayAmount(payAmountBySlug("100-an-hour")!)?.slug).toBe("210000-a-year");
    expect(otherWayAmount(payAmountBySlug("3000-a-month", "pt-BR")!)).toBeUndefined();
  });

  it("adds the common round amounts, without the page itself or its neighbours", () => {
    const item = payAmountBySlug("27-an-hour")!;
    const near = nearbyAmounts(item, 5);
    expect(slugs(near)).toEqual([
      "22-an-hour",
      "23-an-hour",
      "24-an-hour",
      "25-an-hour",
      "26-an-hour",
      "28-an-hour",
      "29-an-hour",
      "30-an-hour",
      "31-an-hour",
      "32-an-hour",
    ]);
    expect(slugs(commonAmounts(item, near))).toEqual([
      "10-an-hour",
      "15-an-hour",
      "20-an-hour",
      "40-an-hour",
      "50-an-hour",
      "100-an-hour",
    ]);
    expect(slugs(commonAmounts(payAmountBySlug("100000-a-year")!))).not.toContain("100000-a-year");
    expect(commonAmounts(payAmountBySlug("3000-a-month", "pt-BR")!)).toEqual([]);
  });

  it("reaches every English page from the hub's common amounts in a few clicks", () => {
    const next = (slug: string) => {
      const item = payAmountBySlug(slug)!;
      const near = nearbyAmounts(item, 5);
      const other = otherWayAmount(item);
      return [...near, ...commonAmounts(item, near), ...(other ? [other] : [])].map((o) => o.slug);
    };
    const seen = new Map<string, number>([["25-an-hour", 0]]);
    const queue = ["25-an-hour"];
    while (queue.length) {
      const slug = queue.shift()!;
      for (const to of next(slug)) {
        if (seen.has(to)) continue;
        seen.set(to, seen.get(slug)! + 1);
        queue.push(to);
      }
    }
    expect(seen.size).toBe(PAY_AMOUNTS.length);
    expect(Math.max(...seen.values())).toBeLessThanOrEqual(12);
  });
});
