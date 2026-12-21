// The words and addresses of India's in-hand salary pages (src/lean/pages/salary-lpa.tsx), in English only: Indian
// searches for "12 lpa in hand salary" are in English. Each page lives beside the pay amount pages, under
// /salary-to-hourly-calculator, so the same rewrite serves it (src/lean/paths.ts SALARY_AMOUNT_SLUG).
import { payAmountPath } from "./amounts";
import type { InLabourKind } from "./in-labour";
import { IN_RULES, IN_TAX_YEAR, inHand, LAKH, lpaSlug, rupees } from "./in-tax";

export const IN_HAND_HUB_SLUG = "in-hand-salary-calculator";
export const IN_HAND_HUB_PATH = payAmountPath(IN_HAND_HUB_SLUG);
// The day the rules below were last checked against their sources (src/features/salaries/lib/in-tax.ts).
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

// Primary sources, shown on every page (src/features/salaries/lib/in-tax.ts quotes each rule).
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

// India's gratuity, salary hike and leave encashment calculators (src/lean/pages/salary-in-labour.tsx), English only,
// beside the in-hand pages under /salary-to-hourly-calculator. The sums and their sources are src/features/salaries/lib/in-labour.ts.
export const IN_LABOUR_CHECKED = "2026-12-16";

export const IN_LABOUR_SLUG: Record<InLabourKind, string> = {
  gratuity: "gratuity-calculator",
  hike: "salary-hike-calculator",
  leave: "leave-encashment-calculator",
};

export function inLabourPath(kind: InLabourKind): string {
  return payAmountPath(IN_LABOUR_SLUG[kind]);
}

// Each page's title (no site name: it would not fit), description, the answer llms.txt quotes, and its link text.
export const IN_LABOUR_META: Record<
  InLabourKind,
  { title: string; description: string; answer: string; link: string }
> = {
  gratuity: {
    title: "Gratuity calculator 2026: formula, ₹20 lakh limit, tax free",
    description:
      "Free gratuity calculator for India: 15/26 × last basic + DA × years, 5 year rule, 1 year for fixed term, ₹20 lakh cap and the tax-free amount for 2026.",
    answer:
      "Gratuity is 15 days' wages (basic + DA ÷ 26 × 15) for each year of service, a part year over six months counted as a year, after five years (one on a fixed-term contract), up to ₹20 lakh. ₹60,000 a month for 20 years 7 months gives ₹7,26,923, all tax free.",
    link: "Gratuity calculator",
  },
  hike: {
    title: "Salary hike calculator: new CTC, % hike and in hand pay",
    description:
      "Free salary hike calculator for India: enter your CTC and hike % to see the new CTC and in hand pay a month, or old and new CTC to get the hike %.",
    answer:
      "New CTC = current CTC × (1 + hike % ÷ 100); hike % = (new − old) ÷ old × 100. A 10% hike on 12 LPA is ₹13,20,000, ₹10,000 a month more on paper and ₹9,220 a month more in hand (FY 2026-27, new regime).",
    link: "Salary hike calculator",
  },
  leave: {
    title: "Leave encashment calculator 2026: formula, ₹25 lakh limit",
    description:
      "Free leave encashment calculator for India: basic + DA ÷ 30 × days of leave, and the tax-free amount on retirement or resignation, up to ₹25 lakh.",
    answer:
      "Leave encashment is basic + DA ÷ 30 × days of earned leave. On leaving, a non-government employee's is tax free up to the least of the payment, leave at credit (30 days a year at most), ten months' pay and ₹25 lakh. ₹30,000 a month and 320 days give ₹3,20,000, ₹3,00,000 of it tax free.",
    link: "Leave encashment calculator",
  },
};

export const IN_HAND_LINK = "In hand salary calculator (India)";
// The English salary hub's heading over these links (src/lean/pages/salary-hub.tsx).
export const IN_LINKS_TITLE = "India: in hand salary, gratuity, hike and leave";
