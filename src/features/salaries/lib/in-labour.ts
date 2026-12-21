// India's gratuity, salary hike and leave encashment calculators (src/lean/pages/salary-in-labour.tsx), in English.
// The same code reads a form's fields on the server, which prints each page's example, and in the browser
// (src/lean/client/in-labour.ts): text in, the result's rows (already in rupees) and the sentence under them out.
// Every rule is quoted from a primary source, checked on IN_LABOUR_CHECKED (src/features/salaries/lib/in-copy.ts):
//
// - Code on Social Security, 2020 (No. 36 of 2020; in force from 21 November 2025, PIB release 2192524,
//   https://www.pib.gov.in/PressReleasePage.aspx?PRID=2192524; text https://www.indiacode.nic.in/handle/123456789/16823):
//   s. 53(1): gratuity after continuous service of at least five years, on superannuation, retirement,
//     resignation, death or disablement, or the end of a fixed-term contract; the five years are not needed on
//     death, disablement or the expiry of fixed-term employment;
//   s. 53(2): fifteen days' wages for every completed year of service or part of it in excess of six months, at
//     the wages last drawn; pro rata for fixed-term employees;
//   s. 53 Explanation 3: for a monthly rated employee, the monthly wage last drawn divided by 26, times 15;
//   s. 53(3): no more than the amount the Central Government notifies; ₹20,00,000 under the repealed Payment of
//     Gratuity Act, 1972 (S.O. 1420(E), 29 March 2018), kept in force by s. 164(2)(a);
//   s. 2(88): wages are basic pay, dearness allowance and retaining allowance, plus whatever the excluded
//     allowances take above half of all pay;
//   First Schedule, Chapter V: every factory, mine, plantation, port and railway company, and every shop or
//     establishment with ten or more employees on any day of the preceding twelve months.
//   PIB release 2192524: "Fixed-term employees become eligible for gratuity after one year of continuous service
//   (earlier five years)"; Social Security (Central) Rules, 2026 (G.S.R. 344(E), 8 May 2026).
// - Income-tax Act, 2025 (https://egazette.gov.in/WriteReadData/2025/265620.pdf), s. 19(1) Table:
//   Sl. 5: gratuity under the Payment of Gratuity Act, 1972 is deducted as far as it is the amount its s. 4(2) and
//     (3) give (now s. 53(2) and (3) of the Code);
//   Sl. 6: any other gratuity, the least of the gratuity received, the notified limit (₹20,00,000, CBDT
//     Notification 16/2019, S.O. 1213(E)) and half a month's average salary of the last ten months for each
//     completed year; s. 19(2)(a): the limit is for a whole working life;
//   Sl. 13: a Central or State Government employee's leave encashment at retirement is deducted in full;
//   Sl. 14: anyone else's, the least of the cash equivalent of earned leave at credit (counting no more than
//     thirty days for every year of actual service), ten months' average salary, the notified limit (₹25,00,000
//     from 1 April 2023, CBDT Notification 31/2023, PIB release 1927265) and the payment received; s. 19(2)(f):
//     the limit is for a whole working life;
//   s. 19(2)(b): "salary" for Sl. 6 and 14 is basic pay and dearness allowance;
//   s. 536(2)(j): notifications under the 1961 Act stay in force under the 2025 Act.
// - CCS (Leave) Rules, 1972, rule 39(2)(b) (DoPT, https://documents.doptcirculars.nic.in/D2/D02est/updatedccsleaverulesN9ExV.pdf):
//   the cash equivalent of earned leave is pay plus dearness allowance divided by 30, times the days of leave.
import { IN_MAX_CTC, inHand, parseCtc, rupees } from "./in-tax";
import { parseAmount } from "./parse-amount";

export const IN_LABOUR_KINDS = ["gratuity", "hike", "leave"] as const;
export type InLabourKind = (typeof IN_LABOUR_KINDS)[number];

// Each form's id on its page, which the script reads to know its calculator.
export const IN_LABOUR_FORM_ID: Record<InLabourKind, string> = {
  gratuity: "gr",
  hike: "hk",
  leave: "le",
};

export const GRATUITY_RULES = {
  // s. 53(2) and Explanation 3: 15 days' wages a year, a month counted as 26 days.
  days: 15,
  monthDays: 26,
  // s. 53(1): five years of continuous service; one year on a fixed-term contract (PIB 2192524).
  minYears: 5,
  fixedTermMinYears: 1,
  // s. 53(2): a part year counts when it is more than six months.
  roundAboveMonths: 6,
  // s. 53(3) with S.O. 1420(E); and the income tax limit for any other gratuity (Notification 16/2019).
  cap: 2_000_000,
  taxCap: 2_000_000,
} as const;

export const LEAVE_RULES = {
  // Income-tax Act, 2025, s. 19(1) Table Sl. 14: ten months' average salary, thirty days a year of service,
  // ₹25 lakh (Notification 31/2023, from 1 April 2023; ₹3 lakh before).
  months: 10,
  daysPerYear: 30,
  taxCap: 2_500_000,
  oldTaxCap: 300_000,
  // CCS (Leave) Rules, rule 39(2)(b): (pay + DA) ÷ 30.
  monthDays: 30,
} as const;

// "covered": the employer has ten or more employees (Code on Social Security, First Schedule). "fixed": a
// fixed-term contract there. "other": an employer outside the Code, whose gratuity is a policy, not a right.
export type GratuityCover = "covered" | "fixed" | "other";

export type Gratuity = {
  // The years the formula counts: a part year over six months rounds up when covered; completed years otherwise.
  years: number;
  eligible: boolean;
  // The formula's amount, before the cap.
  formula: number;
  // What the law gives (covered), or the formula (other).
  due: number;
  received: number;
  taxFree: number;
  taxable: number;
};

export function gratuity({
  wage,
  years,
  months = 0,
  cover = "covered",
  received,
}: {
  // Basic pay and dearness allowance last drawn, a month (for "other", the last ten months' average).
  wage: number;
  years: number;
  months?: number;
  cover?: GratuityCover;
  // What the employer actually pays, when it differs from the formula.
  received?: number;
}): Gratuity {
  const r = GRATUITY_RULES;
  if (cover === "other") {
    const formula = (wage / 2) * years;
    const paid = received ?? formula;
    const taxFree = Math.min(paid, formula, r.taxCap);
    return {
      years,
      eligible: years >= 1,
      formula,
      due: formula,
      received: paid,
      taxFree,
      taxable: paid - taxFree,
    };
  }
  const counted = years + (months > r.roundAboveMonths ? 1 : 0);
  const eligible = years >= (cover === "fixed" ? r.fixedTermMinYears : r.minYears);
  const formula = eligible ? ((wage * r.days) / r.monthDays) * counted : 0;
  const due = Math.min(formula, r.cap);
  const paid = received ?? due;
  // Sl. 5: tax free as far as it is the amount the law gives.
  const taxFree = Math.min(paid, due);
  return {
    years: eligible ? counted : years,
    eligible,
    formula,
    due,
    received: paid,
    taxFree,
    taxable: paid - taxFree,
  };
}

export type LeaveWhen = "leaving" | "service";
export type LeaveEmployer = "private" | "government";

export type LeaveEncashment = {
  day: number;
  payout: number;
  // Sl. 14's limbs, for a non-government employee leaving.
  credit: number;
  tenMonths: number;
  taxFree: number;
  taxable: number;
};

export function leaveEncashment({
  wage,
  days,
  divisor = LEAVE_RULES.monthDays,
  years,
  employer = "private",
  when = "leaving",
  average = wage,
}: {
  // Basic pay and dearness allowance, a month.
  wage: number;
  days: number;
  divisor?: 30 | 26;
  // Completed years of service, for the thirty days a year cap.
  years: number;
  employer?: LeaveEmployer;
  when?: LeaveWhen;
  // The last ten months' average basic and DA.
  average?: number;
}): LeaveEncashment {
  const r = LEAVE_RULES;
  const day = wage / divisor;
  const payout = day * days;
  const credit = (average / r.monthDays) * Math.min(days, r.daysPerYear * years);
  const tenMonths = average * r.months;
  const taxFree =
    when === "service"
      ? 0
      : employer === "government"
        ? payout
        : Math.min(payout, credit, tenMonths, r.taxCap);
  return { day, payout, credit, tenMonths, taxFree, taxable: payout - taxFree };
}

export type SalaryHike = {
  from: number;
  to: number;
  percent: number;
  // The raise in the period entered, and in the other one (a year's raise a month, or a month's a year).
  raise: number;
  other: number;
  // In hand a month before and after (FY 2026-27, new regime, src/features/salaries/lib/in-tax.ts), for a yearly CTC up to
  // ₹50 lakh; null otherwise.
  handFrom: number | null;
  handTo: number | null;
};

export function salaryHike({
  from,
  percent,
  to,
  period = "year",
}: {
  from: number;
  percent?: number;
  // A new salary instead of a percentage: the hike is worked out from it.
  to?: number;
  period?: "year" | "month";
}): SalaryHike {
  const next = to ?? from * (1 + (percent ?? 0) / 100);
  const raise = next - from;
  const hand = (ctc: number) =>
    period === "year" && ctc > 0 && ctc <= IN_MAX_CTC ? inHand(ctc).month : null;
  return {
    from,
    to: next,
    percent: ((next - from) / from) * 100,
    raise,
    other: period === "year" ? raise / 12 : raise * 12,
    handFrom: hand(from),
    handTo: hand(next),
  };
}

// The result rows, in order, by calculator.
export const IN_LABOUR_ROWS = {
  gratuity: ["years", "gratuity", "taxFree", "taxable"],
  hike: ["to", "percent", "raise", "other", "handFrom", "handTo", "handRise"],
  leave: ["day", "payout", "taxFree", "taxable"],
} as const satisfies Record<InLabourKind, readonly string[]>;

export type InLabourResult = { rows: Record<string, string>; note: string };

const int = (text: string | undefined, max: number): number | null => {
  const value = Number((text ?? "").trim() || "0");
  return Number.isInteger(value) && value >= 0 && value <= max ? value : null;
};
const money = (text: string | undefined) => parseAmount(text ?? "", ".");
const pct = (value: number) =>
  `${Number(value.toFixed(2)).toLocaleString("en-IN", { maximumFractionDigits: 2 })}%`;
const yearsText = (years: number) => `${years} year${years === 1 ? "" : "s"}`;

// A form's fields as text (names as the page prints them) → its result, or null while an amount is missing.
export function inLabourResult(
  kind: InLabourKind,
  field: Record<string, string>,
): InLabourResult | null {
  if (kind === "gratuity") {
    const wage = money(field.w);
    const years = int(field.y, 60);
    const months = int(field.m, 11);
    if (!wage || years === null || months === null) return null;
    const cover = (["covered", "fixed", "other"] as const).find((c) => c === field.c) ?? "covered";
    const actual = field.r?.trim() ? money(field.r) : undefined;
    if (actual === null) return null;
    const g = gratuity({ wage, years, months, cover, received: actual });
    const rows = {
      years: yearsText(g.years),
      gratuity: rupees(g.received),
      taxFree: rupees(g.taxFree),
      taxable: rupees(g.taxable),
    };
    let note: string;
    if (!g.eligible && cover !== "other")
      note =
        cover === "fixed"
          ? "Not due yet: a fixed-term contract needs one year of service."
          : "Not due yet: gratuity needs five years of continuous service, unless the job ends by death or disablement.";
    else if (cover === "other")
      note = `Your employer is outside the gratuity law, so any gratuity is its own policy. Up to ${rupees(g.taxFree)} of it is tax free: half a month's pay for each of ${yearsText(years)} completed.`;
    else
      note = `${g.formula > GRATUITY_RULES.cap ? `The formula gives ${rupees(g.formula)}, capped at ₹20 lakh. ` : ""}15 days' pay (${rupees(wage)} ÷ 26 × 15) for each of ${yearsText(g.years)}${months > GRATUITY_RULES.roundAboveMonths ? `, the last ${months} months counted as a year` : ""}.`;
    return { rows, note };
  }
  if (kind === "leave") {
    const wage = money(field.w);
    const days = int(field.d, 2000);
    const years = int(field.y, 60);
    if (!wage || days === null || years === null) return null;
    const divisor = field.v === "26" ? 26 : 30;
    const employer = field.e === "government" ? "government" : "private";
    const when = field.t === "service" ? "service" : "leaving";
    const l = leaveEncashment({ wage, days, divisor, years, employer, when });
    const rows = {
      day: rupees(l.day),
      payout: rupees(l.payout),
      taxFree: rupees(l.taxFree),
      taxable: rupees(l.taxable),
    };
    const note =
      when === "service"
        ? "Leave encashed while you stay in the job is taxed in full as salary."
        : employer === "government"
          ? "A Central or State Government employee's leave encashment at retirement is tax free in full."
          : `Tax free is the least of: ${rupees(l.payout)} paid, ${rupees(l.credit)} for leave at credit (at most 30 days a year of service), ${rupees(l.tenMonths)} for ten months' pay, and ₹25 lakh.`;
    return { rows, note };
  }
  const period = field.p === "month" ? "month" : "year";
  const from = period === "year" ? parseCtc(field.a ?? "") : money(field.a);
  if (!from) return null;
  const newText = field.n?.trim();
  const to = newText ? (period === "year" ? parseCtc(newText) : money(newText)) : undefined;
  if (to === null) return null;
  const percentText = (field.h ?? "").replace("%", "").trim();
  const percent = Number(percentText || "0");
  if (to === undefined && (!Number.isFinite(percent) || percent < -100 || percent > 1000))
    return null;
  const h = salaryHike({ from, percent, to, period });
  const none = "n/a";
  const rows = {
    to: rupees(h.to),
    percent: pct(h.percent),
    raise: rupees(h.raise),
    other: rupees(h.other),
    handFrom: h.handFrom === null ? none : rupees(h.handFrom),
    handTo: h.handTo === null ? none : rupees(h.handTo),
    handRise: h.handFrom === null || h.handTo === null ? none : rupees(h.handTo - h.handFrom),
  };
  const note =
    period === "month"
      ? "In hand pay is worked out from a yearly CTC: pick CTC a year to see it."
      : h.handFrom === null || h.handTo === null
        ? "In hand pay is worked out for a CTC up to ₹50 lakh a year."
        : "In hand a month: FY 2026-27, new tax regime, EPF on the ₹25,000 wage ceiling and ₹2,500 professional tax.";
  return { rows, note };
}
