// CLT rules for 2026; the laws and their links are in src/data/salaries/br-labor.json.
import { cents, inss2026, irrf2026, type IrrfResult } from "./br-net";

const DAY = 86_400_000;

export function parseDay(text: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text.trim());
  if (!match) return null;
  const date = new Date(Date.UTC(Number(match[1]), Number(match[2]) - 1, Number(match[3])));
  // A day the month doesn't have (31/04) rolls over in Date.UTC: refuse it instead.
  return date.getUTCDate() === Number(match[3]) && date.getUTCMonth() === Number(match[2]) - 1
    ? date
    : null;
}

const addDays = (date: Date, days: number) => new Date(date.getTime() + days * DAY);
const daysBetween = (from: Date, to: Date) => Math.round((to.getTime() - from.getTime()) / DAY) + 1;

function addMonths(date: Date, months: number, day = date.getUTCDate()): Date {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + months;
  const last = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  return new Date(Date.UTC(year, month, Math.min(day, last)));
}

export function serviceYears(start: Date, end: Date): number {
  let years = 0;
  while (addMonths(start, 12 * (years + 1), start.getUTCDate()) <= addDays(end, 1)) years += 1;
  return years;
}

// A remaining fraction of 15 days or more counts as a month (CLT art. 146).
export function monthsFrom(start: Date, end: Date): number {
  if (end < start) return 0;
  let months = 0;
  while (addMonths(start, months + 1, start.getUTCDate()) <= addDays(end, 1)) months += 1;
  const rest = daysBetween(addMonths(start, months, start.getUTCDate()), end);
  return months + (rest >= 15 ? 1 : 0);
}

// The 13º counts each calendar month with 15 or more days worked (Lei 4.090).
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

export type Taxed = { inss: number; irrf: IrrfResult };

export function taxes(amount: number, dependents = 0): Taxed {
  const inss = amount > 0 ? inss2026(amount) : 0;
  return { inss, irrf: irrf2026(amount, inss, dependents) };
}

// s: dispensa sem justa causa, p: pedido de demissão, j: justa causa, a: acordo (art. 484-A).
export type Exit = "s" | "p" | "j" | "a";
// i: indenizado (paid, not worked), t: trabalhado (or waived), n: not given on resigning.
export type Notice = "i" | "t" | "n";

const FGTS_FINE = { s: 0.4, a: 0.2, p: 0, j: 0 } as const;
// The share of the FGTS balance that may be withdrawn on leaving (Lei 8.036 art. 20).
const FGTS_WITHDRAW = { s: 1, a: 0.8, p: 0, j: 0 } as const;

export type RescisaoInput = {
  salary: number;
  start: Date;
  end: Date;
  exit: Exit;
  notice: Notice;
  overdue?: number;
  fgts?: number | null;
  dependents?: number;
};

export type Rescisao = {
  years: number;
  noticeDays: number;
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
  // Pay the employer keeps when the employee resigns without notice (art. 487 § 2º).
  discount: number;
  inss: number;
  irrf: number;
  gross: number;
  net: number;
  fgtsBalance: number;
  fgtsEstimated: boolean;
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
  // A whole month worked counts as 30 days, February too.
  const monthStart = new Date(Date.UTC(end.getUTCFullYear(), end.getUTCMonth(), 1));
  const wholeMonth = start <= monthStart && addDays(end, 1).getUTCDate() === 1;
  const balanceDays = wholeMonth
    ? 30
    : Math.min(30, daysBetween(start > monthStart ? start : monthStart, end));
  const yearStart = new Date(Date.UTC(end.getUTCFullYear(), 0, 1));
  const thirteenthMonths =
    exit === "j" ? 0 : calendarMonths(start > yearStart ? start : yearStart, projectedEnd);
  // No proportional férias after a justa causa (Súmula 171 TST).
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

// Abono pecuniário: a third of a 30-day period (art. 143).
const ABONO_DAYS = 10;

export type FeriasInput = {
  salary: number;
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

// The night hour is 52'30" (art. 73 § 1º): 7 clock hours from 22h to 5h pay as 8.
export const NIGHT_HOUR = 60 / 52.5;
const NIGHT_RATE = 0.2;

export type HoraExtraInput = {
  salary: number;
  divisor: number;
  at50: number;
  at100: number;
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

const FGTS_RATE = { clt: 0.08, apprentice: 0.02 } as const;
// 3% a year credited monthly (Lei 8.036 art. 13), Caixa's 0,2466% a month.
const FGTS_MONTHLY_INTEREST = 1.03 ** (1 / 12) - 1;

// Lei 8.036 art. 20-D, annex: the band's share of the balance plus its fixed part.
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
  deposits: number;
  balance: number;
  fine40: number;
  fine20: number;
  aniversario: number;
};

export function fgts2026(input: FgtsInput): Fgts {
  const rate = input.apprentice ? FGTS_RATE.apprentice : FGTS_RATE.clt;
  const months = Math.max(0, Math.floor(input.months));
  const monthly = cents(rate * input.salary);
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
