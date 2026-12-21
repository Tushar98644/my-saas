// Mexico's aguinaldo and finiquito (or liquidación) for an employee in 2026, gross and after the ISR withheld. Used by
// the calculator pages (src/lean/pages/salary-mx-labor.tsx) and their script (src/lean/client/mx-labor.ts). The ISR
// tariff, UMA and minimum wage are Mexico's sueldo neto calculator's (./mx-net.ts). General minimum wage zone.
//
// Sources (checked 2026-12-15):
// - Ley Federal del Trabajo, https://www.diputados.gob.mx/LeyesBiblio/pdf/LFT.pdf:
//   art. 87 aguinaldo of at least 15 days' salary, paid before 20 December, and the part for the time worked by who
//   did not work the whole year; art. 76 (reform DOF 27-12-2022) 12 days of vacation in the first year, two more a
//   year up to 20 in the fifth, then two more every five years; art. 79 vacations are paid out in proportion to the
//   time worked when the job ends before the year; art. 80 prima vacacional of at least 25%; art. 89 a monthly salary
//   is divided by 30 for the daily one, and indemnities take the daily salary with the share of the benefits of
//   art. 84 (the salario diario integrado); art. 162 prima de antigüedad of 12 days a year, on a salary of at least
//   the minimum wage and at most twice it (art. 485 and 486), owed on any dismissal and on a resignation after 15
//   years; art. 48 three months' salary for an unjustified dismissal; art. 50 fr. II 20 days a year when the employer
//   refuses to reinstate the worker (art. 49) or the worker leaves for the employer's fault (art. 51 and 52).
// - Ley del ISR art. 93: fr. XIV exempts the aguinaldo up to 30 UMA and the prima vacacional up to 15 UMA; fr. XIII
//   exempts indemnities and the prima de antigüedad up to 90 UMA for each year of service, a fraction of more than
//   six months counting as a year; fr. I exempts the minimum-wage worker's legal minimum benefits. Art. 96, last
//   paragraph: payments for separation are withheld at the rate of the ISR on the last ordinary monthly salary over
//   that salary, or by the tariff when they are less than that salary. Reglamento de la LISR art. 174: the optional
//   withholding for the aguinaldo and prima vacacional (÷ 365 × 30,4, added to the month's salary, the extra ISR
//   over that monthly amount is the rate).
// - UMA 2026 $117.31 (INEGI); minimum wage 2026 $315.04 (CONASAMI): see ./mx-net.ts.
// Methods chosen here, said on the pages: proportional parts count days (÷ 365); the 3 months are 90 days; the
// prima de antigüedad and the 20 days are paid for the fraction of a year too; the separation rate applies to the
// taxed part only; the pending salary and vacation days are taxed at the month's art. 96 rate (tariff and subsidio
// in proportion to the days); the aguinaldo and prima vacacional by art. 174 RLISR; the worker's IMSS quotas only
// on the pending salary days. Salarios caídos (art. 48) and PTU are not included.

import {
  cents,
  imss2026,
  ISR_2026,
  isrTable2026,
  MINIMUM_WAGE_DAY_2026,
  MONTH_DAYS,
  mxNet2026,
  UMA_DAY_2026,
} from "./mx-net";

export const AGUINALDO_DAYS = 15;
export const VACATION_PREMIUM = 0.25;
export const SALARY_MONTH_DAYS = 30;
export const SENIORITY_DAYS = 12;
export const SENIORITY_CAP_MINIMUMS = 2;
export const SENIORITY_RESIGN_YEARS = 15;
export const INDEMNITY_DAYS = 90;
export const INDEMNITY_YEAR_DAYS = 20;
export const EXEMPT_UMA = { aguinaldo: 30, premium: 15, separation: 90 } as const;

// The exempt amounts in 2026: $3,519.30, $1,759.65 and $10,557.90 a year of service.
export const AGUINALDO_EXEMPT_2026 = cents(EXEMPT_UMA.aguinaldo * UMA_DAY_2026);
export const PREMIUM_EXEMPT_2026 = cents(EXEMPT_UMA.premium * UMA_DAY_2026);
export const SEPARATION_EXEMPT_2026 = cents(EXEMPT_UMA.separation * UMA_DAY_2026);
// The prima de antigüedad's salary cap, $630.08 a day.
export const SENIORITY_CAP_2026 = cents(SENIORITY_CAP_MINIMUMS * MINIMUM_WAGE_DAY_2026);

// Vacation days in a year of service (the first is 1), LFT art. 76 since 2023.
export function vacationDays(year: number): number {
  if (year < 1) return 0;
  if (year <= 5) return 10 + 2 * year;
  return 22 + 2 * Math.floor((year - 6) / 5);
}

// The tariff's ISR on a month's income, unrounded: the differences and rates below round once, at the end.
export function tariff2026(income: number): number {
  if (income <= 0) return 0;
  let row: (typeof ISR_2026)[number] = ISR_2026[0];
  for (const next of ISR_2026) if (income >= next.from) row = next;
  return row.fixed + (income - row.from) * row.rate;
}

// The art. 174 RLISR withholding on a yearly payment's taxed part, with the tariff on the ordinary monthly salary.
export function isrArt174(taxed: number, monthly: number): number {
  if (taxed <= 0) return 0;
  const month = (taxed / 365) * MONTH_DAYS;
  const extra = tariff2026(monthly + month) - tariff2026(monthly);
  return cents(taxed * (extra / month));
}

// The same payment added to the month's salary instead (art. 96, the tariff alone).
export function isrArt96(taxed: number, monthly: number): number {
  if (taxed <= 0) return 0;
  return cents(tariff2026(monthly + taxed) - tariff2026(monthly));
}

// The minimum wage or less (over a month of 30,4 days, as ./mx-net.ts): the legal minimum benefits are exempt
// (LISR art. 93 fr. I).
const atMinimum = (monthly: number) => mxNet2026({ gross: monthly }).minimum;

export type MxAguinaldo = {
  daily: number;
  days: number;
  worked: number;
  gross: number;
  exempt: number;
  taxed: number;
  isr: number;
  // The art. 96 alternative, for comparison.
  isr96: number;
  net: number;
};

// The aguinaldo for `worked` days of the year (365 for all of it) at a monthly salary and `days` of aguinaldo.
export function mxAguinaldo2026({
  monthly,
  days = AGUINALDO_DAYS,
  worked = 365,
}: {
  monthly: number;
  days?: number;
  worked?: number;
}): MxAguinaldo {
  const daily = cents(monthly / SALARY_MONTH_DAYS);
  const share = Math.min(Math.max(worked, 0), 365) / 365;
  const gross = cents((monthly / SALARY_MONTH_DAYS) * Math.max(days, AGUINALDO_DAYS) * share);
  const free = atMinimum(monthly) && days <= AGUINALDO_DAYS;
  const exempt = free ? gross : Math.min(gross, AGUINALDO_EXEMPT_2026);
  const taxed = cents(gross - exempt);
  const isr = isrArt174(taxed, monthly);
  return {
    daily,
    days: Math.max(days, AGUINALDO_DAYS),
    worked: Math.min(Math.max(worked, 0), 365),
    gross,
    exempt,
    taxed,
    isr,
    isr96: isrArt96(taxed, monthly),
    net: cents(gross - isr),
  };
}

export type MxReason = "renuncia" | "despido" | "justificado";

export type FiniquitoInput = {
  monthly: number;
  // ISO dates, YYYY-MM-DD: the first day and the last day worked.
  start: string;
  end: string;
  reason: MxReason;
  // An unjustified dismissal's 20 days a year (LFT art. 50 fr. II).
  twenty?: boolean;
  // Salary days worked and not yet paid, and vacation days from past years not taken.
  pending?: number;
  pendingVacation?: number;
  aguinaldoDays?: number;
  premium?: number;
};

export type MxFiniquito = {
  daily: number;
  // The salario diario integrado: the daily salary with the aguinaldo and prima vacacional shares.
  integrated: number;
  // Complete years, the exact years (days ÷ 365), the days of the year of service in progress, and the years the
  // ISR exemption counts.
  years: number;
  exact: number;
  yearDays: number;
  exemptYears: number;
  vacationDays: number;
  aguinaldoShare: number;
  items: {
    salary: number;
    aguinaldo: number;
    vacation: number;
    premium: number;
    seniority: number;
    indemnity: number;
    twenty: number;
  };
  seniorityBase: number;
  seniorityApplies: boolean;
  finiquito: number;
  liquidacion: number;
  gross: number;
  exempt: { aguinaldo: number; premium: number; separation: number };
  isr: { ordinary: number; yearly: number; separation: number };
  imss: number;
  tax: number;
  net: number;
};

const DAY = 86_400_000;

// The pages' worked examples: a dismissal after three and a half years at $15,000 a month, and the aguinaldo of
// $12,000 a month (also quoted by llms.txt).
export const FINIQUITO_EXAMPLE: FiniquitoInput = {
  monthly: 15_000,
  start: "2023-01-16",
  end: "2026-07-15",
  reason: "despido",
  twenty: true,
  pending: 15,
};
export const AGUINALDO_EXAMPLE = 12_000;

// An ISO date as UTC milliseconds, or null.
export function parseIsoDate(value: string): number | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (!match) return null;
  const [year, month, day] = [Number(match[1]), Number(match[2]) - 1, Number(match[3])];
  const time = Date.UTC(year, month, day);
  const date = new Date(time);
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month || date.getUTCDate() !== day)
    return null;
  return time;
}

// The finiquito (and the liquidación on a dismissal) between two dates, or null when the dates don't make sense.
export function mxFiniquito2026(input: FiniquitoInput): MxFiniquito | null {
  const start = parseIsoDate(input.start);
  const last = parseIsoDate(input.end);
  if (start === null || last === null || last < start || !(input.monthly > 0)) return null;
  const after = last + DAY;
  const from = new Date(start);
  const anniversary = (years: number) =>
    Date.UTC(from.getUTCFullYear() + years, from.getUTCMonth(), from.getUTCDate());
  let years = new Date(after).getUTCFullYear() - from.getUTCFullYear();
  if (anniversary(years) > after) years -= 1;
  const totalDays = Math.round((after - start) / DAY);
  const yearDays = Math.round((after - anniversary(years)) / DAY);
  const exact = totalDays / 365;
  const exemptYears = years + (yearDays > 182.5 ? 1 : 0);

  const monthly = input.monthly;
  const dailyExact = monthly / SALARY_MONTH_DAYS;
  const daily = cents(dailyExact);
  const aguinaldoDays = Math.max(input.aguinaldoDays ?? AGUINALDO_DAYS, AGUINALDO_DAYS);
  const premiumRate = Math.max(input.premium ?? VACATION_PREMIUM, VACATION_PREMIUM);
  const vacationYear = vacationDays(years + 1);
  const integrated = cents(dailyExact * (1 + (aguinaldoDays + vacationYear * premiumRate) / 365));

  // The aguinaldo for the days of the last calendar year worked.
  const yearStart = Date.UTC(new Date(last).getUTCFullYear(), 0, 1);
  const aguinaldoShare = Math.min(Math.round((after - Math.max(start, yearStart)) / DAY), 365);

  const pending = Math.max(input.pending ?? 0, 0);
  const vacationOwed = (vacationYear * yearDays) / 365 + Math.max(input.pendingVacation ?? 0, 0);
  const salary = cents(dailyExact * pending);
  const aguinaldo = cents((dailyExact * aguinaldoDays * aguinaldoShare) / 365);
  const vacation = cents(dailyExact * vacationOwed);
  const premium = cents(vacation * premiumRate);

  const dismissed = input.reason !== "renuncia";
  const seniorityApplies = dismissed || years >= SENIORITY_RESIGN_YEARS;
  const seniorityBase = Math.min(Math.max(integrated, MINIMUM_WAGE_DAY_2026), SENIORITY_CAP_2026);
  const seniority = seniorityApplies ? cents(SENIORITY_DAYS * seniorityBase * exact) : 0;
  const unjust = input.reason === "despido";
  const indemnity = unjust ? cents(INDEMNITY_DAYS * integrated) : 0;
  const twenty = unjust && input.twenty ? cents(INDEMNITY_YEAR_DAYS * integrated * exact) : 0;

  const finiquito = cents(salary + aguinaldo + vacation + premium);
  const liquidacion = cents(seniority + indemnity + twenty);
  const gross = cents(finiquito + liquidacion);

  // ISR: the minimum-wage worker's legal minimum benefits are exempt.
  const minimum = atMinimum(monthly);
  const exemptAguinaldo =
    minimum && aguinaldoDays <= AGUINALDO_DAYS
      ? aguinaldo
      : Math.min(aguinaldo, AGUINALDO_EXEMPT_2026);
  const exemptPremium =
    minimum && premiumRate <= VACATION_PREMIUM ? premium : Math.min(premium, PREMIUM_EXEMPT_2026);
  const exemptSeparation = Math.min(liquidacion, cents(SEPARATION_EXEMPT_2026 * exemptYears));
  const month = mxNet2026({ gross: monthly });
  const ordinary = cents((salary + vacation) * (month.tax / monthly));
  const yearly = isrArt174(cents(aguinaldo - exemptAguinaldo + premium - exemptPremium), monthly);
  const taxedSeparation = cents(liquidacion - exemptSeparation);
  const separation =
    taxedSeparation <= 0
      ? 0
      : taxedSeparation < monthly
        ? isrTable2026(taxedSeparation)
        : cents(taxedSeparation * (tariff2026(monthly) / monthly));
  const imss = month.minimum ? 0 : cents((imss2026(monthly).quota * pending) / MONTH_DAYS);
  const tax = cents(ordinary + yearly + separation);

  return {
    daily,
    integrated,
    years,
    exact,
    yearDays,
    exemptYears,
    vacationDays: vacationYear,
    aguinaldoShare,
    items: { salary, aguinaldo, vacation, premium, seniority, indemnity, twenty },
    seniorityBase,
    seniorityApplies,
    finiquito,
    liquidacion,
    gross,
    exempt: { aguinaldo: exemptAguinaldo, premium: exemptPremium, separation: exemptSeparation },
    isr: { ordinary, yearly, separation },
    imss,
    tax,
    net: cents(gross - tax - imss),
  };
}
