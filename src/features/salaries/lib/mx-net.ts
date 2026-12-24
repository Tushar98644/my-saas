// General minimum wage zone, a month of 30.4 days as the SAT uses; links are in mx-net.json.

// Monthly tariff: on income from `from`, the fixed quota plus `rate` of the part above `from`.
export const ISR_2026 = [
  { from: 0.01, fixed: 0, rate: 0.0192 },
  { from: 844.6, fixed: 16.22, rate: 0.064 },
  { from: 7_168.52, fixed: 420.95, rate: 0.1088 },
  { from: 12_598.03, fixed: 1_011.68, rate: 0.16 },
  { from: 14_644.65, fixed: 1_339.14, rate: 0.1792 },
  { from: 17_533.65, fixed: 1_856.84, rate: 0.2136 },
  { from: 35_362.84, fixed: 5_665.16, rate: 0.2352 },
  { from: 55_736.69, fixed: 10_457.09, rate: 0.3 },
  { from: 106_410.51, fixed: 25_659.23, rate: 0.32 },
  { from: 141_880.67, fixed: 37_009.69, rate: 0.34 },
  { from: 425_642, fixed: 133_488.54, rate: 0.35 },
] as const;

export const UMA_DAY_2026 = 117.31;
export const UMA_MONTH_2026 = 3_566.22;

export const SUBSIDY_2026 = { rate: 0.1502, upTo: 11_492.66 } as const;

export const MONTH_DAYS = 30.4;
export const MINIMUM_WAGE_DAY_2026 = 315.04;

// Rates on the whole SBC, the rate on the part above 3 UMA, and the SBC's ceiling in UMA.
export const IMSS_2026 = {
  cash: 0.0025,
  pensioners: 0.00375,
  disability: 0.00625,
  retirement: 0.01125,
  excess: 0.004,
  excessFrom: 3,
  ceiling: 25,
} as const;

export const IMSS_RATE_2026 =
  IMSS_2026.cash + IMSS_2026.pensioners + IMSS_2026.disability + IMSS_2026.retirement;

export const SBC_FACTOR = (365 + 15 + 12 * 0.25) / 365;

export function cents(value: number): number {
  return Math.round(Number((value * 100).toPrecision(12))) / 100;
}

export const SUBSIDY_AMOUNT_2026 = cents(UMA_MONTH_2026 * SUBSIDY_2026.rate);

// At or below it nothing is withheld and the employer pays the IMSS.
export const MINIMUM_WAGE_MONTH_2026 = cents(MINIMUM_WAGE_DAY_2026 * MONTH_DAYS);

export function isrTable2026(income: number): number {
  if (income <= 0) return 0;
  let row: (typeof ISR_2026)[number] = ISR_2026[0];
  for (const next of ISR_2026) if (income >= next.from) row = next;
  return cents(row.fixed + (income - row.from) * row.rate);
}

export type ImssResult = { sbc: number; quota: number };

export function imss2026(gross: number): ImssResult {
  const sbc = cents(Math.min((gross / MONTH_DAYS) * SBC_FACTOR, IMSS_2026.ceiling * UMA_DAY_2026));
  const excess = Math.max(0, sbc - IMSS_2026.excessFrom * UMA_DAY_2026);
  const quota = cents(MONTH_DAYS * (sbc * IMSS_RATE_2026 + excess * IMSS_2026.excess));
  return { sbc, quota };
}

export type MxNet = {
  gross: number;
  minimum: boolean;
  isr: number;
  subsidy: number;
  tax: number;
  imss: ImssResult;
  net: number;
};

export function mxNet2026({ gross }: { gross: number }): MxNet {
  const minimum = gross <= MINIMUM_WAGE_MONTH_2026;
  const isr = isrTable2026(gross);
  const subsidy = gross <= SUBSIDY_2026.upTo ? SUBSIDY_AMOUNT_2026 : 0;
  const tax = minimum ? 0 : cents(Math.max(0, isr - subsidy));
  const imss = minimum ? { sbc: imss2026(gross).sbc, quota: 0 } : imss2026(gross);
  return { gross, minimum, isr, subsidy, tax, imss, net: cents(gross - tax - imss.quota) };
}
