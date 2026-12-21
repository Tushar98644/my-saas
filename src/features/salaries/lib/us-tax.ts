// US take-home pay on a wage, for tax year 2026: a single filer with the standard deduction, federal income tax and
// the employee's FICA (Social Security and Medicare). State and local tax, credits, pre-tax savings and other
// deductions are left out, so it is an estimate. Sources, checked 2026-12-14:
// - Brackets and standard deduction: IRS Rev. Proc. 2025-32, sec. 4.01 Table 3 (unmarried individuals) and
//   sec. 4.14(1), in Internal Revenue Bulletin 2025-45, https://www.irs.gov/irb/2025-45_IRB
//   (PDF: https://www.irs.gov/pub/irs-drop/rp-25-32.pdf).
// - Social Security 6.2% up to $184,500 and Medicare 1.45% with no limit: IRS Publication 15 (2026),
//   https://www.irs.gov/publications/p15; the same base in SSA's 2026 COLA fact sheet,
//   https://www.ssa.gov/news/en/cola/factsheets/2026.html.
// - Additional Medicare Tax, 0.9% withheld on wages over $200,000 whatever the filing status: IRS Topic 560,
//   https://www.irs.gov/taxtopics/tc560, and Topic 751, https://www.irs.gov/taxtopics/tc751.
// - States with no tax on wages (8 with no individual income tax, and Washington, which taxes capital gains only):
//   Tax Foundation, 2026 State Income Tax Rates and Brackets,
//   https://taxfoundation.org/data/all/state/state-income-tax-rates-2026/.

export const US_TAX_YEAR = 2026;

export const US_STANDARD_DEDUCTION = 16_100;

// Each rate applies to taxable income above `from`, up to the next bracket's `from`.
export const US_SINGLE_BRACKETS: readonly { from: number; rate: number }[] = [
  { from: 0, rate: 0.1 },
  { from: 12_400, rate: 0.12 },
  { from: 50_400, rate: 0.22 },
  { from: 105_700, rate: 0.24 },
  { from: 201_775, rate: 0.32 },
  { from: 256_225, rate: 0.35 },
  { from: 640_600, rate: 0.37 },
];

export const SOCIAL_SECURITY = { rate: 0.062, wageBase: 184_500 } as const;
export const MEDICARE = { rate: 0.0145, extraRate: 0.009, extraOver: 200_000 } as const;

// The states that don't tax wages, in alphabetical order.
export const NO_WAGE_TAX_STATES = [
  "Alaska",
  "Florida",
  "Nevada",
  "New Hampshire",
  "South Dakota",
  "Tennessee",
  "Texas",
  "Washington",
  "Wyoming",
] as const;

export function usFederalIncomeTax(gross: number): number {
  const taxable = Math.max(0, gross - US_STANDARD_DEDUCTION);
  let tax = 0;
  US_SINGLE_BRACKETS.forEach(({ from, rate }, i) => {
    const to = US_SINGLE_BRACKETS[i + 1]?.from ?? Infinity;
    if (taxable > from) tax += (Math.min(taxable, to) - from) * rate;
  });
  return tax;
}

export type UsTakeHome = {
  gross: number;
  incomeTax: number;
  socialSecurity: number;
  medicare: number;
  takeHome: number;
  month: number;
  biweek: number;
};

// A year's wages from one job, before tax, to what is left after federal tax: yearly, monthly and every two weeks.
export function usTakeHome(gross: number): UsTakeHome {
  const incomeTax = usFederalIncomeTax(gross);
  const socialSecurity = Math.min(gross, SOCIAL_SECURITY.wageBase) * SOCIAL_SECURITY.rate;
  const medicare =
    gross * MEDICARE.rate + Math.max(0, gross - MEDICARE.extraOver) * MEDICARE.extraRate;
  const takeHome = gross - incomeTax - socialSecurity - medicare;
  return {
    gross,
    incomeTax,
    socialSecurity,
    medicare,
    takeHome,
    month: takeHome / 12,
    biweek: takeHome / 26,
  };
}
