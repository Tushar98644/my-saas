// Brazil's labour sums for a CLT employee in 2026: rescisão, férias, hora extra, FGTS and 13º salário. Used by the
// calculator pages (src/lean/pages/salary-br-labor.tsx) and their script (src/lean/client/br-labor.ts). The INSS and
// the income tax (IRRF, with Lei 15.270/2025's reduction) are src/features/salaries/lib/br-net.ts, never repeated here.
//
// Sources (checked 2026-12-15):
// - CLT (Decreto-Lei 5.452/1943): saldo de salário by the 30-day month; aviso prévio, art. 487 (§ 1º the indemnified
//   notice counts as time of service, § 2º the employee who leaves without notice loses that pay); acordo, art.
//   484-A (half the indemnified notice and half the FGTS fine, 80% of the FGTS balance); férias, arts. 130, 134,
//   142, 143 (abono pecuniário, a third of the days), 145 and 146 (proportional férias, 1/12 a month or fraction of
//   15 days or more); hora extra, art. 59 and CF art. 7º XVI (at least 50%); adicional noturno, art. 73 (20%, the
//   night hour is 52'30"): https://www.planalto.gov.br/ccivil_03/decreto-lei/del5452.htm
// - Aviso prévio proporcional: Lei 12.506/2011, 30 days plus 3 a year of service, at most 90; Nota Técnica
//   CGRT/SRT/MTE 184/2012 counts the 3 days from the first full year.
// - 13º salário: Lei 4.090/1962 (1/12 a month, 15 days make a month) and Lei 4.749/1965 (first half by 30
//   November with no deduction, the rest by 20 December); INSS on it apart from the month's salary; IRRF taxed
//   exclusively at source, with the reduction of Lei 9.250/1995 art. 3º-A § 3º (Lei 15.270/2025) and the simplified
//   discount as an option (IN RFB 1.500/2014 art. 13 § 8º, from IN RFB 2.141/2023).
// - Férias: IRRF apart from the month's salary (IN RFB 1.500/2014 art. 29, simplified discount § 5º); abono
//   pecuniário and indemnified férias pay no INSS (Lei 8.212/1991 art. 28 § 9º, d and e-6) and no IRRF (Súmula 386
//   STJ; Solução de Divergência Cosit 1/2009 for the abono); aviso prévio indenizado pays no IRRF (Lei 7.713/1988
//   art. 6º V) and no INSS (STJ, Tema 478).
// - FGTS: Lei 8.036/1990, art. 13 (3% a year), art. 15 (8%, 2% for apprentices), art. 18 (40% fine, 20% in an
//   acordo), art. 20-D and its annex (saque-aniversário, Lei 13.932/2019): https://www.planalto.gov.br/ccivil_03/leis/l8036consol.htm
// - DSR on overtime: Lei 605/1949 art. 7º and Súmula 172 TST; Sundays and holidays paid double: Súmula 146 TST.
import { cents, inss2026, irrf2026, type IrrfResult } from "./br-net";

// ---- Dates (YYYY-MM-DD, in UTC so no time zone moves a day) ----

const DAY = 86_400_000;

export function parseDay(text: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!match) return null;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  // A day the month doesn't have (31/04, 13th month) rolls over in Date.UTC: refuse it instead.
  return date.getUTCDate() === Number(match[3]) && date.getUTCMonth() === Number(match[2]) - 1
    ? date
    : null;
}

const addDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY);
const daysBetween = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / DAY) + 1;

// The same day a number of months later, or the month's last day when it has none (31 January + 1 = 28 February).
function addMonths(date: Date, months: number, day = date.getUTCDate()): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + months;
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, last)));
}

// Full years of service from the start day to the last day (both worked).
export function serviceYears(start: Date, end: Date): number {
  let years = 0;
  while (addMonths(start, 12 * (years + 1), start.getUTCDate()) <= addDays(end, 1)) years += 1;
  return years;
}

// Months from a start day to an end day, a remaining fraction of 15 days or more counting as one (art. 146).
export function monthsFrom(start: Date, end: Date): number {
  if (end < start) return 0;
  let months = 0;
  while (addMonths(start, months + 1, start.getUTCDate()) <= addDays(end, 1)) months += 1;
  const rest = daysBetween(addMonths(start, months, start.getUTCDate()), end);
  return months + (rest >= 15 ? 1 : 0);
}

// The 13º's twelfths from a start day to an end day: each calendar month with 15 or more days worked (Lei 4.090).
export function calendarMonths(start: Date, end: Date): number {
  let count = 0;
  let month = new Date(Date.UTC(start.getUTCFullYear(), start.getUTCMonth(), 1));
  while (month <= end) {
    const next = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 1));
    const from = start > month ? start : month;
    const to = end < addDays(next, -1) ? end : addDays(next, -1);
    if (daysBetween(from, to) >= 15) count += 1;
    month = next;
  }
  return count;
}

// ---- Taxes on one payment: INSS by the 2026 table, then IRRF on what's left (src/features/salaries/lib/br-net.ts) ----

export type Taxed = { inss: number; irrf: IrrfResult };

export function taxes(amount: number, dependents = 0): Taxed {
  const inss = amount > 0 ? inss2026(amount) : 0;
  return { inss, irrf: irrf2026(amount, inss, dependents) };
}

// ---- Rescisão ----

// s: dispensa sem justa causa, p: pedido de demissão, j: justa causa, a: acordo (art. 484-A).
export type Exit = "s" | "p" | "j" | "a";
// i: indenizado (paid, not worked), t: trabalhado (or waived), n: not given by the employee who resigned.
export type Notice = "i" | "t" | "n";

export const FGTS_FINE = { s: 0.4, a: 0.2, p: 0, j: 0 } as const;
// The share of the FGTS balance the worker may withdraw on leaving (art. 20 of Lei 8.036; 80% in an acordo).
export const FGTS_WITHDRAW = { s: 1, a: 0.8, p: 0, j: 0 } as const;

export type RescisaoInput = {
  salary: number;
  start: Date;
  // The last day worked.
  end: Date;
  exit: Exit;
  notice: Notice;
  // Full férias periods earned and not taken.
  overdue?: number;
  // The FGTS balance; estimated from the salary and the months of service when missing.
  fgts?: number | null;
  dependents?: number;
};

export type Rescisao = {
  years: number;
  noticeDays: number;
  // The notice days paid without work (half in an acordo), which also push the end date for the 13º and férias.
  paidNoticeDays: number;
  projectedEnd: Date;
  balanceDays: number;
  thirteenthMonths: number;
  vacationMonths: number;
  saldo: number;
  aviso: number;
  thirteenth: number;
  ferias: number;
  terco: number;
  // The month's pay the employer keeps when the employee resigns without notice (art. 487 § 2º).
  discount: number;
  inss: number;
  irrf: number;
  gross: number;
  net: number;
  fgtsBalance: number;
  fgtsEstimated: boolean;
  // 8% on the saldo, the indemnified notice and the 13º, deposited with the termination.
  fgtsDeposit: number;
  fine: number;
  withdraw: number;
};

export function noticeDays(years: number): number {
  return 30 + 3 * Math.min(20, years);
}

export function rescisao2026(input: RescisaoInput): Rescisao {
  const { salary, start, end, exit, notice } = input;
  const dependents = input.dependents ?? 0;
  const day = salary / 30;
  const years = serviceYears(start, end);
  const days = noticeDays(years);
  const indemnified = notice === "i" && (exit === "s" || exit === "a");
  const paidNoticeDays = indemnified ? (exit === "a" ? Math.floor(days / 2) : days) : 0;
  const projectedEnd = addDays(end, paidNoticeDays);
  // The last month's days, from its first or the start day, up to 30; a whole month worked is 30 (February too).
  const monthStart = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 1));
  const wholeMonth = start <= monthStart && addDays(end, 1).getUTCDate() === 1;
  const balanceDays = wholeMonth
    ? 30
    : Math.min(30, daysBetween(start > monthStart ? start : monthStart, end));
  const yearStart = new Date(Date.UTC(end.getUTCFullYear(), 0, 1));
  const thirteenthMonths =
    exit === "j" ? 0 : calendarMonths(start > yearStart ? start : yearStart, projectedEnd);
  // Proportional férias from the last anniversary of the start day (none after a justa causa, Súmula 171 TST).
  const periodStart = addMonths(start, 12 * years, start.getUTCDate());
  const vacationMonths = exit === "j" ? 0 : monthsFrom(periodStart, projectedEnd);
  const saldo = cents(day * balanceDays);
  const aviso = cents(day * paidNoticeDays);
  const thirteenth = cents((salary / 12) * thirteenthMonths);
  const ferias = cents(salary * Math.max(0, input.overdue ?? 0) + (salary / 12) * vacationMonths);
  const terco = cents(ferias / 3);
  const discount = exit === "p" && notice === "n" ? cents(salary) : 0;
  const onSaldo = taxes(saldo, dependents);
  const onThirteenth = taxes(thirteenth, dependents);
  const inss = cents(onSaldo.inss + onThirteenth.inss);
  const irrf = cents(onSaldo.irrf.tax + onThirteenth.irrf.tax);
  const gross = cents(saldo + aviso + thirteenth + ferias + terco);
  const fgtsEstimated = !(input.fgts && input.fgts > 0);
  const fgtsBalance = fgtsEstimated
    ? fgts2026({ salary, months: monthsFrom(start, end) }).balance
    : cents(input.fgts ?? 0);
  const fgtsDeposit = cents(FGTS_RATE.clt * (saldo + aviso + thirteenth));
  const fine = cents(FGTS_FINE[exit] * (fgtsBalance + fgtsDeposit));
  const withdraw = cents(FGTS_WITHDRAW[exit] * (fgtsBalance + fgtsDeposit) + fine);
  return {
    years,
    noticeDays: days,
    paidNoticeDays,
    projectedEnd,
    balanceDays,
    thirteenthMonths,
    vacationMonths,
    saldo,
    aviso,
    thirteenth,
    ferias,
    terco,
    discount,
    inss,
    irrf,
    gross,
    net: cents(gross - inss - irrf - discount),
    fgtsBalance,
    fgtsEstimated,
    fgtsDeposit,
    fine,
    withdraw,
  };
}

// ---- Férias ----

// The days a worker may sell (abono pecuniário): a third of a 30-day period (art. 143).
export const ABONO_DAYS = 10;

export type FeriasInput = {
  salary: number;
  // Overtime and other variable pay, as the average of the period (art. 142 § 5º).
  average?: number;
  days: number;
  sell: boolean;
  dependents?: number;
};

export type Ferias = {
  days: number;
  ferias: number;
  terco: number;
  abono: number;
  abonoTerco: number;
  inss: number;
  irrf: IrrfResult;
  net: number;
};

export function ferias2026(input: FeriasInput): Ferias {
  const day = (input.salary + (input.average ?? 0)) / 30;
  // Selling 10 days leaves at most 20 to rest; a split period has at least 5 days (art. 134 § 1º).
  const days = Math.max(5, Math.min(input.sell ? 30 - ABONO_DAYS : 30, Math.round(input.days)));
  const ferias = cents(day * days);
  const terco = cents(ferias / 3);
  const abono = input.sell ? cents(day * ABONO_DAYS) : 0;
  const abonoTerco = cents(abono / 3);
  const taxed = taxes(cents(ferias + terco), input.dependents ?? 0);
  return {
    days,
    ferias,
    terco,
    abono,
    abonoTerco,
    inss: taxed.inss,
    irrf: taxed.irrf,
    net: cents(ferias + terco + abono + abonoTerco - taxed.inss - taxed.irrf.tax),
  };
}

// ---- Hora extra ----

// The night hour of 52 minutes and 30 seconds (art. 73 § 1º): 7 clock hours from 22h to 5h pay as 8.
export const NIGHT_HOUR = 60 / 52.5;
export const NIGHT_RATE = 0.2;

export type HoraExtraInput = {
  salary: number;
  divisor: number;
  at50: number;
  at100: number;
  // Clock hours worked between 22h and 5h.
  night: number;
  workdays: number;
  restDays: number;
};

export type HoraExtra = {
  hour: number;
  at50: number;
  at100: number;
  nightHours: number;
  night: number;
  dsr: number;
  total: number;
};

export function horaExtra2026(input: HoraExtraInput): HoraExtra {
  const hour = input.salary / input.divisor;
  const at50 = cents(hour * 1.5 * input.at50);
  const at100 = cents(hour * 2 * input.at100);
  const nightHours = input.night * NIGHT_HOUR;
  const night = cents(hour * NIGHT_RATE * nightHours);
  const extra = at50 + at100 + night;
  const dsr = input.workdays > 0 ? cents((extra / input.workdays) * input.restDays) : 0;
  return {
    hour: cents(hour),
    at50,
    at100,
    nightHours,
    night,
    dsr,
    total: cents(extra + dsr),
  };
}

// ---- FGTS ----

export const FGTS_RATE = { clt: 0.08, apprentice: 0.02 } as const;
// 3% a year credited monthly (Lei 8.036 art. 13): (1,03)^(1/12) − 1, Caixa's 0,2466% a month.
export const FGTS_MONTHLY_INTEREST = 1.03 ** (1 / 12) - 1;

// Saque-aniversário (Lei 8.036 art. 20-D, annex): the band's share of the balance plus its fixed part.
export const SAQUE_ANIVERSARIO = [
  { upTo: 500, rate: 0.5, extra: 0 },
  { upTo: 1_000, rate: 0.4, extra: 50 },
  { upTo: 5_000, rate: 0.3, extra: 150 },
  { upTo: 10_000, rate: 0.2, extra: 650 },
  { upTo: 15_000, rate: 0.15, extra: 1_150 },
  { upTo: 20_000, rate: 0.1, extra: 1_900 },
  { upTo: Infinity, rate: 0.05, extra: 2_900 },
] as const;

export function saqueAniversario(balance: number): number {
  if (balance <= 0) return 0;
  const band = SAQUE_ANIVERSARIO.find((row) => balance <= row.upTo) ?? SAQUE_ANIVERSARIO[6];
  return cents(balance * band.rate + band.extra);
}

export type FgtsInput = { salary: number; months: number; apprentice?: boolean };

export type Fgts = {
  monthly: number;
  // What the employer deposits over the months: the salary's, the 13º's and the férias third's, by the month.
  deposits: number;
  // The deposits with 3% a year, no TR and no profit share.
  balance: number;
  fine40: number;
  fine20: number;
  aniversario: number;
};

export function fgts2026(input: FgtsInput): Fgts {
  const rate = input.apprentice ? FGTS_RATE.apprentice : FGTS_RATE.clt;
  const months = Math.max(0, Math.floor(input.months));
  const monthly = cents(rate * input.salary);
  // A month's deposit with a twelfth of the 13º and a twelfth of the férias' third.
  const deposit = rate * input.salary * (1 + 1 / 12 + 1 / 36);
  const j = FGTS_MONTHLY_INTEREST;
  const balance = cents(months ? (deposit * ((1 + j) ** months - 1)) / j : 0);
  return {
    monthly,
    deposits: cents(deposit * months),
    balance,
    fine40: cents(balance * 0.4),
    fine20: cents(balance * 0.2),
    aniversario: saqueAniversario(balance),
  };
}

// ---- 13º salário ----

export type DecimoInput = { salary: number; months: number; dependents?: number };

export type Decimo = {
  months: number;
  gross: number;
  first: number;
  inss: number;
  irrf: IrrfResult;
  second: number;
  net: number;
};

export function decimo2026(input: DecimoInput): Decimo {
  const months = Math.max(0, Math.min(12, Math.floor(input.months)));
  const gross = cents((input.salary / 12) * months);
  const first = cents(gross / 2);
  const taxed = taxes(gross, input.dependents ?? 0);
  const net = cents(gross - taxed.inss - taxed.irrf.tax);
  return {
    months,
    gross,
    first,
    inss: taxed.inss,
    irrf: taxed.irrf,
    second: cents(net - first),
    net,
  };
}
