// The words and addresses of India's in-hand salary pages (src/lean/pages/salary-lpa.tsx), in English only: Indian
// searches for "12 lpa in hand salary" are in English. Each page lives beside the pay amount pages, under
// /salary-to-hourly-calculator, so the same rewrite serves it (src/lean/paths.ts SALARY_AMOUNT_SLUG).
import { payAmountPath } from "./amounts";
import { IN_RULES, IN_TAX_YEAR, inHand, LAKH, lpaSlug, rupees } from "./in-tax";

export const IN_HAND_HUB_SLUG = "in-hand-salary-calculator";
export const IN_HAND_HUB_PATH = payAmountPath(IN_HAND_HUB_SLUG);
// The day the rules below were last checked against their sources (src/lib/pay/in-tax.ts).
export const IN_CHECKED = "2026-12-14";

export function lpaPath(lpa: number): string {
  return payAmountPath(lpaSlug(lpa));
}

// "12 LPA", "3.5 LPA".
export function lpaName(lpa: number): string {
  return `${lpa} LPA`;
}

export const IN_HUB_META = {
  title: `In hand salary calculator India (FY ${IN_TAX_YEAR})`,
  description: `Free in hand salary calculator for India: enter your CTC to see your monthly take home pay after EPF, professional tax and income tax, FY ${IN_TAX_YEAR}.`,
};

// What a page answers, in its title, description and first lines: the month's in-hand pay, new regime, EPF on
// the wage ceiling.
export function lpaMeta(lpa: number) {
  const pay = inHand(lpa * LAKH);
  const month = rupees(pay.month);
  return {
    title: `${lpaName(lpa)} in hand salary: ${month} a month`,
    description: `${lpaName(lpa)} in hand salary is ${month} a month in FY ${IN_TAX_YEAR}, new tax regime. See EPF, professional tax and income tax line by line, and the old regime.`,
    answer: `${month} a month in hand, from a CTC of ${rupees(pay.ctc)} a year, under the new tax regime for FY ${IN_TAX_YEAR}.`,
    pay,
  };
}

// The assumptions every page states, in one place.
export const IN_BASIS = `Basic pay at ${IN_RULES.basicShare * 100}% of CTC, EPF at 12% of basic up to the ${rupees(IN_RULES.pfWageCeiling)} monthly wage ceiling, ${rupees(IN_RULES.professionalTax)} professional tax a year, employer EPF inside the CTC, no gratuity or bonus in it.`;

// Primary sources, shown on every page (src/lib/pay/in-tax.ts quotes each rule).
export const IN_SOURCES = [
  {
    text: "Income-tax Act, 2025 (sections 19, 156, 202), Gazette of India",
    href: "https://egazette.gov.in/WriteReadData/2025/265620.pdf",
  },
  {
    text: "Finance Bill, 2026: 4% cess and old regime rates for tax year 2026-27",
    href: "https://www.indiabudget.gov.in/doc/Finance_Bill.pdf",
  },
  {
    text: "Income Tax Department: slabs, rebate and surcharge",
    href: "https://www.incometax.gov.in/iec/foportal/help/individual/return-applicable-1",
  },
  {
    text: "EPFO: rates of contribution",
    href: "https://www.epfindia.gov.in/site_docs/PDFs/MiscPDFs/ContributionRate.pdf",
  },
  {
    text: "PIB: EPF wage ceiling raised to ₹25,000 from 17 September 2026",
    href: "https://www.pib.gov.in/PressReleasePage.aspx?PRID=2313829",
  },
] as const;
