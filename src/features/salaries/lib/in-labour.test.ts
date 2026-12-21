import { describe, expect, it } from "vitest";
import { IN_LABOUR_META } from "./in-copy";
import { gratuity, inLabourResult, leaveEncashment, salaryHike } from "./in-labour";

describe("India's gratuity", () => {
  it("pays 15/26 of the last basic + DA for each year, a part year over six months counted", () => {
    // The textbook example (₹60,000, 20 years 7 months): 60,000 × 15 × 21 ÷ 26 = ₹7,26,923.
    const g = gratuity({ wage: 60_000, years: 20, months: 7 });
    expect(g.years).toBe(21);
    expect(Math.round(g.due)).toBe(726_923);
    expect(g.taxable).toBe(0);
    // Exactly six months is not "in excess of six months" (s. 53(2)).
    expect(gratuity({ wage: 60_000, years: 20, months: 6 }).years).toBe(20);
  });

  it("asks five years of service, one on a fixed-term contract, and caps the amount at ₹20 lakh", () => {
    expect(gratuity({ wage: 60_000, years: 4, months: 11 }).due).toBe(0);
    expect(Math.round(gratuity({ wage: 40_000, years: 1, months: 8, cover: "fixed" }).due)).toBe(
      46_154,
    );
    const capped = gratuity({ wage: 200_000, years: 30 });
    expect(Math.round(capped.formula)).toBe(3_461_538);
    expect(capped.due).toBe(2_000_000);
    // Paid above the law's amount: the rest is taxed.
    expect(gratuity({ wage: 200_000, years: 30, received: 2_500_000 }).taxable).toBe(500_000);
  });

  it("keeps tax free, outside the law, half a month's pay for each completed year, up to ₹20 lakh", () => {
    const g = gratuity({ wage: 60_000, years: 20, months: 7, cover: "other" });
    expect(g.taxFree).toBe(600_000);
    expect(gratuity({ wage: 60_000, years: 20, cover: "other", received: 800_000 }).taxable).toBe(
      200_000,
    );
    expect(gratuity({ wage: 300_000, years: 20, cover: "other" }).taxFree).toBe(2_000_000);
  });
});

describe("India's leave encashment", () => {
  it("pays basic + DA ÷ 30 a day and keeps tax free the least of the four limits", () => {
    // ₹30,000 and 320 days: ₹3,20,000 paid, ₹3,00,000 (ten months) tax free.
    const l = leaveEncashment({ wage: 30_000, days: 320, years: 20 });
    expect(l.payout).toBe(320_000);
    expect(l.taxFree).toBe(300_000);
    expect(l.taxable).toBe(20_000);
    // Thirty days a year of service at most: 5 years count 150 days.
    expect(leaveEncashment({ wage: 30_000, days: 200, years: 5 }).taxFree).toBe(150_000);
    // ₹25 lakh at most.
    expect(leaveEncashment({ wage: 1_000_000, days: 300, years: 30 }).taxFree).toBe(2_500_000);
    expect(leaveEncashment({ wage: 30_000, days: 320, years: 20, when: "service" }).taxFree).toBe(
      0,
    );
    expect(
      leaveEncashment({ wage: 30_000, days: 320, years: 20, employer: "government" }).taxable,
    ).toBe(0);
    expect(
      Math.round(leaveEncashment({ wage: 30_000, days: 320, years: 20, divisor: 26 }).payout),
    ).toBe(369_231);
  });
});

describe("India's salary hike", () => {
  it("works out the new CTC, the hike % and the in hand pay either side", () => {
    const up = salaryHike({ from: 1_200_000, percent: 10 });
    expect(up.to).toBeCloseTo(1_320_000);
    expect(up.other).toBeCloseTo(10_000);
    expect(Math.round(up.handFrom ?? 0)).toBe(93_792);
    expect(Math.round(up.handTo ?? 0)).toBe(103_012);
    expect(salaryHike({ from: 1_200_000, to: 1_500_000 }).percent).toBe(25);
    expect(salaryHike({ from: 50_000, percent: 8, period: "month" }).handTo).toBeNull();
    expect(salaryHike({ from: 4_800_000, percent: 10 }).handTo).toBeNull();
  });
});

describe("the forms", () => {
  it("read the fields as the page prints them, and wait for the amounts", () => {
    expect(
      inLabourResult("gratuity", { w: "60,000", y: "20", m: "7", c: "covered" })?.rows,
    ).toEqual({
      years: "21 years",
      gratuity: "₹7,26,923",
      taxFree: "₹7,26,923",
      taxable: "₹0",
    });
    expect(inLabourResult("gratuity", { w: "", y: "20", m: "7" })).toBeNull();
    expect(inLabourResult("gratuity", { w: "60000", y: "20", m: "13" })).toBeNull();
    expect(inLabourResult("leave", { w: "30000", d: "320", y: "20" })?.rows.taxFree).toBe(
      "₹3,00,000",
    );
    const hike = inLabourResult("hike", { a: "12 LPA", h: "10", p: "year" });
    expect(hike?.rows.to).toBe("₹13,20,000");
    expect(hike?.rows.handRise).toBe("₹9,220");
    expect(inLabourResult("hike", { a: "12,00,000", n: "15", p: "year" })?.rows.percent).toBe(
      "25%",
    );
    expect(inLabourResult("hike", { a: "50000", h: "8", p: "month" })?.rows.handTo).toBe("n/a");
  });

  it("quote the same numbers in llms.txt as the calculators give", () => {
    expect(IN_LABOUR_META.gratuity.answer).toContain("₹7,26,923");
    expect(IN_LABOUR_META.hike.answer).toContain("₹9,220");
    expect(IN_LABOUR_META.leave.answer).toContain("₹3,20,000, ₹3,00,000 of it");
  });
});
