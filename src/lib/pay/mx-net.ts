// Mexico's sueldo neto for an employee paid by the month in 2026: the gross monthly salary less the ISR withheld
// (after the subsidio para el empleo) and the worker's IMSS quotas. Used by the calculator page
// (src/lean/pages/salary-mx-net.tsx) and its script (src/lean/client/mx-net.ts). General minimum wage zone.
//
// Sources (checked 2026-12-15):
// - ISR: monthly tariff of art. 96 LISR, Anexo 8 de la Resolución Miscelánea Fiscal para 2026, DOF 28-12-2025:
//   https://dof.gob.mx/nota_detalle.php?codigo=5777219&fecha=28/12/2025 and
//   https://www.sat.gob.mx/minisitio/NormatividadRMFyRGCE/documentos2026/rmf/anexos/Anexo-8-RMF-2026_DOF-28122025.pdf
//   The first update since 2023 (art. 152 LISR, inflation factor 1.1321); rates unchanged, limits and fixed
//   quotas raised. Rows read from UNAM FCA's copy (Consultorio Fiscal 874, "Cuadros de información permanente
//   2026") because dof.gob.mx and sat.gob.mx did not load from here; every fixed quota follows from the row above
//   it to the cent, and every limit is the 2023 limit × 1.1321.
// - Subsidio para el empleo: Decreto que modifica el diverso que otorga el subsidio para el empleo, DOF 31-12-2025,
//   https://dof.gob.mx/nota_detalle.php?codigo=5777649&fecha=31/12/2025: 15,02% of the monthly UMA for monthly
//   income up to $11,492.66, credited against the month's ISR; what the ISR does not use is neither paid out nor
//   carried over (decree of DOF 01-05-2024, art. primero). January 2026 used 15,59% of the 2025 UMA ($536.21);
//   this file uses the February to December figure.
// - UMA 2026: INEGI, DOF 09-01-2026, from 1 February 2026: $117.31 a day, $3,566.22 a month:
//   https://www.inegi.org.mx/temas/uma/
// - Minimum wage 2026: CONASAMI resolution, DOF 09-12-2025: $315.04 a day (general zone):
//   https://www.gob.mx/conasami/articulos/se-publican-en-el-diario-oficial-de-la-federacion-los-salarios-minimos-vigentes-a-partir-del-1-de-enero-de-2026
//   Who earns only the minimum wage has no ISR withheld (art. 96 LISR), and the employer pays their IMSS quotas
//   (art. 36 Ley del Seguro Social).
// - IMSS worker quotas, Ley del Seguro Social (https://www.diputados.gob.mx/LeyesBiblio/pdf/LSS.pdf), on the
//   salario base de cotización (SBC): enfermedad y maternidad 0,40% of the SBC above 3 UMA (art. 106 fr. II, after
//   the 19th transitory article's cuts), prestaciones en dinero 0,25% (art. 107), gastos médicos de pensionados
//   0,375% (art. 25), invalidez y vida 0,625% (art. 147), cesantía y vejez 1,125% (art. 168 fr. II, unchanged by
//   the 2020 reform, which raises only the employer's share). SBC capped at 25 UMA (art. 28).
// - SBC: the daily salary with the legal minimum benefits (integration factor 1.0493): aguinaldo of 15 days (LFT
//   art. 87), 12 days of vacation in the first year (art. 76, reform DOF 27-12-2022) with a 25% prima vacacional
//   (art. 80): (365 + 15 + 12 × 25%) / 365. https://www.diputados.gob.mx/LeyesBiblio/pdf/LFT.pdf
// - A month is 30.4 days, the average month the SAT and the subsidio decree use.
// No official 2026 worked example was found; the tests check the tariff by hand at $10,000 and $20,000.

// ISR monthly tariff 2026: on income from `from`, the fixed quota plus `rate` of the part above `from`.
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

// IMSS: the worker's rates on the whole SBC, the rate on the part above 3 UMA, and the SBC's ceiling in UMA.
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

// To the cent, halves up: 12 significant digits first, so binary noise never tips a half cent.
export function cents(value: number): number {
  return Math.round(Number((value * 100).toPrecision(12))) / 100;
}

// The subsidio para el empleo a month: 15,02% of the monthly UMA, $535.65.
export const SUBSIDY_AMOUNT_2026 = cents(UMA_MONTH_2026 * SUBSIDY_2026.rate);

// The minimum wage over a month, $9,577.22: at or below it nothing is withheld and the employer pays the IMSS.
export const MINIMUM_WAGE_MONTH_2026 = cents(MINIMUM_WAGE_DAY_2026 * MONTH_DAYS);

// The tariff's ISR on a month's taxable income, before the subsidio.
export function isrTable2026(income: number): number {
  if (income <= 0) return 0;
  let row: (typeof ISR_2026)[number] = ISR_2026[0];
  for (const next of ISR_2026) if (income >= next.from) row = next;
  return cents(row.fixed + (income - row.from) * row.rate);
}

export type ImssResult = { sbc: number; quota: number };

// The worker's IMSS quotas for a month, on the SBC worked out from the monthly salary.
export function imss2026(gross: number): ImssResult {
  const sbc = cents(Math.min((gross / MONTH_DAYS) * SBC_FACTOR, IMSS_2026.ceiling * UMA_DAY_2026));
  const excess = Math.max(0, sbc - IMSS_2026.excessFrom * UMA_DAY_2026);
  const quota = cents(MONTH_DAYS * (sbc * IMSS_RATE_2026 + excess * IMSS_2026.excess));
  return { sbc, quota };
}

export type MxNet = {
  gross: number;
  // The minimum wage or less: no ISR and no IMSS for the worker.
  minimum: boolean;
  isr: number;
  subsidy: number;
  // The ISR withheld: the tariff's less the subsidio, never below zero.
  tax: number;
  imss: ImssResult;
  net: number;
};

// The sueldo neto: the gross month less the ISR withheld and the worker's IMSS quotas.
export function mxNet2026({ gross }: { gross: number }): MxNet {
  const minimum = gross <= MINIMUM_WAGE_MONTH_2026;
  const isr = isrTable2026(gross);
  const subsidy = gross <= SUBSIDY_2026.upTo ? SUBSIDY_AMOUNT_2026 : 0;
  const tax = minimum ? 0 : cents(Math.max(0, isr - subsidy));
  const imss = minimum ? { sbc: imss2026(gross).sbc, quota: 0 } : imss2026(gross);
  return { gross, minimum, isr, subsidy, tax, imss, net: cents(gross - tax - imss.quota) };
}
