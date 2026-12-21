import { describe, expect, it } from "vitest";
import {
  AGUINALDO_EXEMPT_2026,
  FINIQUITO_EXAMPLE,
  mxAguinaldo2026,
  mxFiniquito2026,
  PREMIUM_EXEMPT_2026,
  SENIORITY_CAP_2026,
  SEPARATION_EXEMPT_2026,
  vacationDays,
} from "./mx-labor";

describe("Mexico's labour amounts in 2026", () => {
  it("gives the 2023 vacation table and the 2026 exempt amounts", () => {
    expect([1, 2, 3, 4, 5, 6, 10, 11, 15, 16, 21, 26, 31].map(vacationDays)).toEqual([
      12, 14, 16, 18, 20, 22, 22, 24, 24, 26, 28, 30, 32,
    ]);
    // 30, 15 and 90 UMA of $117.31; twice the $315.04 minimum wage.
    expect(AGUINALDO_EXEMPT_2026).toBe(3_519.3);
    expect(PREMIUM_EXEMPT_2026).toBe(1_759.65);
    expect(SEPARATION_EXEMPT_2026).toBe(10_557.9);
    expect(SENIORITY_CAP_2026).toBe(630.08);
  });

  it("works out the aguinaldo, proportional to the days worked, and its ISR", () => {
    // $300 a day for 180 days: 300 × 15 × 180 ÷ 365; $500 a day for 168 days: 500 × 15 × 168 ÷ 365.
    expect(mxAguinaldo2026({ monthly: 9_000, worked: 180 }).gross).toBe(2_219.18);
    expect(mxAguinaldo2026({ monthly: 15_000, worked: 168 }).gross).toBe(3_452.05);
    // $12,000 a month: $6,000, $2,480.70 taxed. Art. 174: $12,000 and $12,206.61 sit in the 10.88% row, so the
    // rate is 10.88%; art. 96: $14,480.70 reaches the 16% row, $1,312.91 − $946.61.
    expect(mxAguinaldo2026({ monthly: 12_000 })).toEqual({
      daily: 400,
      days: 15,
      worked: 365,
      gross: 6_000,
      exempt: 3_519.3,
      taxed: 2_480.7,
      isr: 269.9,
      isr96: 366.29,
      net: 5_730.1,
    });
    // The minimum wage's 15 days pay no ISR; 30 days at $20,000 a month do.
    expect(mxAguinaldo2026({ monthly: 9_577.22 }).isr).toBe(0);
    expect(mxAguinaldo2026({ monthly: 20_000, days: 30 }).gross).toBe(20_000);
  });

  it("works out the example's liquidación item by item", () => {
    const pay = mxFiniquito2026(FINIQUITO_EXAMPLE);
    expect(pay).not.toBeNull();
    // $500 a day; integrated $500 × (1 + (15 + 18 × 25%) ÷ 365); 1,277 days are 3.4986 years.
    expect(pay).toMatchObject({
      daily: 500,
      integrated: 526.71,
      years: 3,
      yearDays: 181,
      exemptYears: 3,
      vacationDays: 18,
      aguinaldoShare: 196,
      items: {
        salary: 7_500,
        aguinaldo: 4_027.4,
        vacation: 4_463.01,
        premium: 1_115.75,
        seniority: 22_113.16,
        indemnity: 47_403.9,
        twenty: 36_855.27,
      },
      gross: 123_478.49,
      exempt: { aguinaldo: 3_519.3, premium: 1_115.75, separation: 31_673.7 },
    });
    // Separation: $74,698.63 taxed at $1,402.8152 ÷ $15,000 (the tariff unrounded); salary and vacation at the same
    // rate, which the subsidio leaves alone above $11,492.66.
    expect(pay?.isr.separation).toBe(6_985.91);
    expect(pay?.isr.ordinary).toBe(1_118.8);
    expect(pay?.net).toBeCloseTo(123_478.49 - (pay?.tax ?? 0) - (pay?.imss ?? 0), 2);
  });

  it("pays the prima de antigüedad on a resignation only after 15 years, capped at twice the minimum wage", () => {
    const short = mxFiniquito2026({ ...FINIQUITO_EXAMPLE, reason: "renuncia" });
    expect(short?.items).toMatchObject({ seniority: 0, indemnity: 0, twenty: 0 });
    expect(short?.gross).toBe(17_106.16);
    const long = mxFiniquito2026({
      monthly: 20_000,
      start: "2010-03-01",
      end: "2026-11-30",
      reason: "renuncia",
    });
    // 12 × $630.08 a year, $7,560.96, for 6,119 days; 16 years and 275 days count 17 for the exemption.
    expect(long?.seniorityBase).toBe(630.08);
    expect(long?.items.seniority).toBe(126_754.83);
    expect(long?.exemptYears).toBe(17);
    expect(long?.isr.separation).toBe(0);
    const justified = mxFiniquito2026({ ...FINIQUITO_EXAMPLE, reason: "justificado" });
    expect(justified?.items).toMatchObject({ seniority: 22_113.16, indemnity: 0, twenty: 0 });
    const noTwenty = mxFiniquito2026({ ...FINIQUITO_EXAMPLE, twenty: false });
    expect(noTwenty?.items.twenty).toBe(0);
  });

  it("taxes a separation smaller than a month's salary by the tariff, and refuses bad dates", () => {
    // 59 days: no exempt year; 12 × $630.08 × 59 ÷ 365 of prima de antigüedad, taxed by the tariff:
    // $16.22 + 6.4% of ($1,222.18 − $844.60).
    const pay = mxFiniquito2026({
      monthly: 60_000,
      start: "2026-01-01",
      end: "2026-02-28",
      reason: "justificado",
    });
    expect(pay?.exemptYears).toBe(0);
    expect(pay?.items.seniority).toBe(1_222.18);
    expect(pay?.isr.separation).toBe(40.39);
    expect(mxFiniquito2026({ ...FINIQUITO_EXAMPLE, end: "2022-01-01" })).toBeNull();
    expect(mxFiniquito2026({ ...FINIQUITO_EXAMPLE, start: "2023-02-30" })).toBeNull();
    expect(mxFiniquito2026({ ...FINIQUITO_EXAMPLE, monthly: 0 })).toBeNull();
  });
});
