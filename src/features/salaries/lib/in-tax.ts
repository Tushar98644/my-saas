// India's in-hand salary from a CTC (cost to company) for tax year 2026-27 (1 April 2026 to 31 March 2027), the
// first year of the Income-tax Act, 2025, which replaced the 1961 Act from 1 April 2026 (Budget speech 2026-27,
// para 99, https://www.indiabudget.gov.in/doc/budget_speech.pdf; the Budget changed no slab or rate). Every rule
// below is quoted from a primary source:
//
// - Income-tax Act, 2025 (No. 30 of 2025, Gazette of India 21 August 2025,
//   https://egazette.gov.in/WriteReadData/2025/265620.pdf):
//   s. 202(1): the new regime's rates, the default unless the person opts out (Table, Sl. 1-7);
//   s. 202(2)(a)(iv) and (xii): under it, no deduction for professional tax (s. 19(1) Table Sl. 1) and none
//     under Chapter VIII (s. 123, the old 80C) other than those it names;
//   s. 19(1) Table Sl. 1: professional tax ("tax on employment as per article 276(2)") is deducted in full;
//   s. 19(1) Table Sl. 2: standard deduction ₹75,000 under s. 202(1), ₹50,000 in any other case;
//   s. 156(1): old regime rebate, the tax or ₹12,500, whichever is less, if total income is at most ₹5,00,000;
//   s. 156(2): new regime rebate, the tax or ₹60,000 if income is at most ₹12,00,000, and above it the tax less
//     the income over ₹12,00,000 (marginal relief), so tax never exceeds the income above ₹12 lakh;
//   s. 123 with Schedule XV (f): an employee's own contribution to a recognised provident fund counts towards
//     the ₹1,50,000 deduction (old regime only);
//   Schedule XI para 6(a): the employer's provident fund contribution is taxed only above 12% of salary, and
//     s. 17(1)(h) [perquisites] only above ₹7,50,000 a year with NPS and superannuation, neither reached here.
// - Finance Bill, 2026 (https://www.indiabudget.gov.in/doc/Finance_Bill.pdf; Finance Act, 2026 assented
//   30 March 2026, no change to these rates): s. 2(15)-(16), Health and Education Cess at 4% of tax and
//   surcharge; First Schedule Part III Paragraph A(I), the old regime's rates for salary in tax year 2026-27
//   (nil to ₹2,50,000, 5% to ₹5,00,000, 20% to ₹10,00,000, 30% above). Surcharge starts above ₹50 lakh of
//   income (Part III Paragraph F; https://www.incometax.gov.in/iec/foportal/help/individual/return-applicable-1),
//   so this module stops at a CTC of ₹50 lakh, where taxable income is always below it.
// - EPF: employee and employer each pay 12% of basic wages
//   (https://www.epfindia.gov.in/site_docs/PDFs/MiscPDFs/ContributionRate.pdf). The statutory wage ceiling rose
//   from ₹15,000 to ₹25,000 a month on 17 September 2026 (Gazette S.O. 5109(E); PIB release 2313829,
//   https://www.pib.gov.in/PressReleasePage.aspx?PRID=2313829). The employer's share (8.33% to the pension
//   scheme, the rest to EPF) is all inside the CTC, so its split does not change the in-hand pay.
// - Professional tax: a state tax of at most ₹2,500 a year (Constitution, article 276(2); Lok Sabha answer,
//   https://eparlib.nic.in/bitstream/123456789/614629/1/116375.pdf). Some states charge less or none.
// - Basic pay at 50% of CTC is an assumption, not a rule: the labour codes in force since 21 November 2025 count
//   allowances above half of pay as wages (Lok Sabha reply, https://eparlib.sansad.in/bitstream/123456789/3017859/1/AS218_TkgMZU.pdf).
//
// The sums take a full year at today's rules (the EPF ceiling of ₹25,000 for all 12 months), no gratuity, bonus
// or insurance inside the CTC, no other income, and amounts kept to the paisa until shown.

export const IN_TAX_YEAR = "2026-27";
// Above this CTC a surcharge may apply; the pages and calculator stop here.
export const IN_MAX_CTC = 5_000_000;

export const IN_RULES = {
  basicShare: 0.5,
  pfRate: 0.12,
  // Monthly EPF wage ceiling since 17 September 2026 (S.O. 5109(E)); ₹15,000 before.
  pfWageCeiling: 25_000,
  // A year's professional tax, the most a state may charge (article 276(2)).
  professionalTax: 2_500,
  cess: 0.04,
  newRegime: {
    standardDeduction: 75_000,
    // Income-tax Act, 2025, s. 202(1): [upper bound of the slab, rate].
    slabs: [
      [400_000, 0],
      [800_000, 0.05],
      [1_200_000, 0.1],
      [1_600_000, 0.15],
      [2_000_000, 0.2],
      [2_400_000, 0.25],
      [Infinity, 0.3],
    ],
    rebateLimit: 1_200_000,
    rebateMax: 60_000,
  },
  oldRegime: {
    standardDeduction: 50_000,
    // Finance Bill, 2026, First Schedule Part III Paragraph A(I), under 60.
    slabs: [
      [250_000, 0],
      [500_000, 0.05],
      [1_000_000, 0.2],
      [Infinity, 0.3],
    ],
    rebateLimit: 500_000,
    rebateMax: 12_500,
    // s. 123: the most deducted for EPF and the other Schedule XV savings.
    savingsMax: 150_000,
  },
} as const;

type Slabs = readonly (readonly [number, number])[];

// EPF on the statutory ceiling (12% of basic up to ₹25,000 a month: ₹3,000 at most) or on the full basic.
export type PfBasis = "ceiling" | "basic";

export type InRegimeTax = {
  // Income after the deductions the regime allows.
  taxable: number;
  // Tax on the slabs, the rebate under s. 156, the cess and what is paid in the end.
  slabTax: number;
  rebate: number;
  cess: number;
  tax: number;
};

export type InHand = {
  ctc: number;
  pf: PfBasis;
  basic: number;
  // A year's EPF, each side; the employer's is inside the CTC.
  employerPf: number;
  employeePf: number;
  // What the payslip shows before deductions: CTC less the employer's EPF.
  gross: number;
  professionalTax: number;
  newRegime: InRegimeTax;
  oldRegime: InRegimeTax;
  // In hand under the new regime, the default: gross less employee EPF, professional tax and tax.
  year: number;
  month: number;
  // The same under the old regime, claiming only EPF under s. 123 (no HRA, no other savings).
  oldYear: number;
  oldMonth: number;
};

function slabTax(income: number, slabs: Slabs): number {
  let tax = 0;
  let floor = 0;
  for (const [top, rate] of slabs) {
    if (income <= floor) break;
    tax += (Math.min(income, top) - floor) * rate;
    floor = top;
  }
  return tax;
}

export function regimeTax(taxable: number, regime: "new" | "old"): InRegimeTax {
  const rules = regime === "new" ? IN_RULES.newRegime : IN_RULES.oldRegime;
  const income = Math.max(0, taxable);
  const before = slabTax(income, rules.slabs);
  let rebate = 0;
  if (income <= rules.rebateLimit) rebate = Math.min(before, rules.rebateMax);
  // s. 156(2)(b): marginal relief, new regime only.
  else if (regime === "new") rebate = Math.max(0, before - (income - rules.rebateLimit));
  const after = before - rebate;
  const cess = after * IN_RULES.cess;
  return { taxable: income, slabTax: before, rebate, cess, tax: after + cess };
}

// A year's in-hand pay from a yearly CTC in rupees.
export function inHand(
  ctc: number,
  {
    pf = "ceiling",
    professionalTax = IN_RULES.professionalTax,
  }: {
    pf?: PfBasis;
    professionalTax?: number;
  } = {},
): InHand {
  if (!(ctc > 0) || ctc > IN_MAX_CTC) throw new RangeError(`CTC out of range: ${ctc}`);
  const basic = ctc * IN_RULES.basicShare;
  const pfWage = pf === "ceiling" ? Math.min(basic / 12, IN_RULES.pfWageCeiling) * 12 : basic;
  const employerPf = pfWage * IN_RULES.pfRate;
  const employeePf = employerPf;
  const gross = ctc - employerPf;
  const tax = Math.min(professionalTax, gross);
  const newRegime = regimeTax(gross - IN_RULES.newRegime.standardDeduction, "new");
  const oldRegime = regimeTax(
    gross -
      IN_RULES.oldRegime.standardDeduction -
      tax -
      Math.min(employeePf, IN_RULES.oldRegime.savingsMax),
    "old",
  );
  const kept = gross - employeePf - tax;
  const year = kept - newRegime.tax;
  const oldYear = kept - oldRegime.tax;
  return {
    ctc,
    pf,
    basic,
    employerPf,
    employeePf,
    gross,
    professionalTax: tax,
    newRegime,
    oldRegime,
    year,
    month: year / 12,
    oldYear,
    oldMonth: oldYear / 12,
  };
}

// Rupees in India's grouping, whole: ₹1,00,000.
const RUPEES = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

export function rupees(value: number): string {
  // Math.round first, so -0.4 never prints as "-₹0".
  return RUPEES.format(Math.round(value) || 0);
}

// The in-hand calculator's rows, as its page prints them (src/lean/pages/salary-lpa.tsx) and its script rewrites them.
export function inHandRows({ month, oldMonth, year, newRegime, employeePf, gross }: InHand) {
  const amounts = { month, oldMonth, year, tax: newRegime.tax, employeePf, gross };
  return Object.fromEntries(Object.entries(amounts).map(([key, value]) => [key, rupees(value)]));
}

// The LPA (lakh per annum) amounts with a page each: the half lakhs to 10, every lakh to 20, then wider steps.
export const IN_LPAS: readonly number[] = [
  ...Array.from({ length: 15 }, (_, i) => 3 + i * 0.5),
  ...Array.from({ length: 10 }, (_, i) => 11 + i),
  22,
  24,
  25,
  28,
  30,
  35,
  40,
  45,
  50,
];

export const LAKH = 100_000;

// 3.5 LPA → 3-5-lpa-in-hand-salary.
export function lpaSlug(lpa: number): string {
  return `${String(lpa).replace(".", "-")}-lpa-in-hand-salary`;
}

export function lpaBySlug(slug: string): number | undefined {
  return IN_LPAS.find((lpa) => lpaSlug(lpa) === slug);
}

// The amounts either side, for links between pages.
export function nearbyLpas(lpa: number, each = 3): number[] {
  const at = IN_LPAS.indexOf(lpa);
  return IN_LPAS.slice(Math.max(0, at - each), at + each + 1).filter((other) => other !== lpa);
}

// "12", "12.5 LPA", "12 lakh", "₹12,00,000" → rupees a year; null when empty or not a number. Up to 100 is read
// as lakhs (12 → ₹12,00,000). Shared by the in-hand and salary hike calculators (src/lean/client).
export function parseCtc(text: string): number | null {
  const plain = text.toLowerCase().replace(/[₹,\s]|rs\.?|inr|lpa|lakhs?|lacs?/g, "");
  if (!plain || !/^\d+(?:\.\d+)?$/.test(plain)) return null;
  const value = Number(plain);
  return value <= 100 ? value * LAKH : value;
}
