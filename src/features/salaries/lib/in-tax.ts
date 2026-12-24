// Tax year 2026-27, full-year sums; basic pay at 50% of CTC is an assumption, not a rule.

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

export type PfBasis = "ceiling" | "basic";

export type InRegimeTax = {
  taxable: number;
  slabTax: number;
  rebate: number;
  cess: number;
  tax: number;
};

export type InHand = {
  ctc: number;
  pf: PfBasis;
  basic: number;
  employerPf: number;
  employeePf: number;
  gross: number;
  professionalTax: number;
  newRegime: InRegimeTax;
  oldRegime: InRegimeTax;
  year: number;
  month: number;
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

const RUPEES = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
  minimumFractionDigits: 0,
});

export function rupees(value: number): string {
  return RUPEES.format(Math.round(value) || 0);
}

export function inHandRows({ month, oldMonth, year, newRegime, employeePf, gross }: InHand) {
  const amounts = { month, oldMonth, year, tax: newRegime.tax, employeePf, gross };
  return Object.fromEntries(Object.entries(amounts).map(([key, value]) => [key, rupees(value)]));
}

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

export function lpaSlug(lpa: number): string {
  return `${String(lpa).replace(".", "-")}-lpa-in-hand-salary`;
}

export function nearbyLpas(lpa: number, each = 3): number[] {
  const at = IN_LPAS.indexOf(lpa);
  return IN_LPAS.slice(Math.max(0, at - each), at + each + 1).filter((other) => other !== lpa);
}

// Up to 100 is read as lakhs (12 → ₹12,00,000); null when empty or not a number.
export function parseCtc(text: string): number | null {
  const plain = text.toLowerCase().replace(/[₹,\s]|rs\.?|inr|lpa|lakhs?|lacs?/g, "");
  if (!plain || !/^\d+(?:\.\d+)?$/.test(plain)) return null;
  const value = Number(plain);
  return value <= 100 ? value * LAKH : value;
}
