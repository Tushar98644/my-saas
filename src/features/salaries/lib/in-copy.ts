// The words and addresses of India's salary pages, in English only: Indian searches for "12 lpa in hand salary" are
// in English. The in-hand pages (src/lean/pages/salary-lpa.tsx) and the gratuity, salary hike and leave encashment
// calculators (src/lean/pages/salary-in-labour.tsx) live beside the pay amount pages, under
// /salary-to-hourly-calculator, so the same rewrite serves them (src/lean/paths.ts SALARY_AMOUNT_SLUG).
import INDIA from "@/data/salaries/india.json";
import { fmt } from "@/i18n/fmt";
import { payAmountPath } from "./amounts";
import type { InLabourKind } from "./in-labour";
import { IN_RULES, IN_TAX_YEAR, inHand, LAKH, lpaSlug, rupees } from "./in-tax";

// The days the rules were last checked against their sources (./in-tax.ts and ./in-labour.ts quote each one).
export const IN_CHECKED = "2026-12-14";
export const IN_LABOUR_CHECKED = "2026-12-16";

export function checkedOn(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

export const IN_SOURCES = INDIA.sources;
export const IN_COMMON = INDIA.common;
export const IN_HAND_WORDS = INDIA.inHand;
export const IN_HAND_HUB_SLUG = "in-hand-salary-calculator";
export const IN_HAND_HUB_PATH = payAmountPath(IN_HAND_HUB_SLUG);

const { hub, page } = IN_HAND_WORDS;
export const IN_HAND_LINK = hub.link;
// The English salary hub's heading over these links (src/lean/pages/salary-hub.tsx).
export const IN_LINKS_TITLE = hub.linksTitle;
export const IN_HUB_META = {
  title: fmt(hub.title, { taxYear: IN_TAX_YEAR }),
  description: fmt(hub.description, { taxYear: IN_TAX_YEAR }),
};

// The rules' own figures, as every page writes them, and the assumptions it states.
const RULES = {
  taxYear: IN_TAX_YEAR,
  share: `${IN_RULES.basicShare * 100}%`,
  ceiling: rupees(IN_RULES.pfWageCeiling),
  professionalTax: rupees(IN_RULES.professionalTax),
  standard: rupees(IN_RULES.newRegime.standardDeduction),
  rebateLimit: rupees(IN_RULES.newRegime.rebateLimit),
  oldNote: IN_HAND_WORDS.oldNote,
};
export const IN_HAND_VALUES = { ...RULES, basis: fmt(IN_HAND_WORDS.basis, RULES) };

export function lpaPath(lpa: number): string {
  return payAmountPath(lpaSlug(lpa));
}

// "12 LPA", "3.5 LPA".
export function lpaName(lpa: number): string {
  return `${lpa} LPA`;
}

// What a page answers, in its title, description and first lines: the month's in-hand pay, new regime, EPF on
// the wage ceiling.
export function lpaMeta(lpa: number) {
  const pay = inHand(lpa * LAKH);
  const values = {
    name: lpaName(lpa),
    month: rupees(pay.month),
    ctc: rupees(pay.ctc),
    taxYear: IN_TAX_YEAR,
  };
  return {
    title: fmt(page.title, values),
    description: fmt(page.description, values),
    answer: fmt(page.answer, values),
    pay,
  };
}

type Labels = Record<string, string>;
type LabourWords = Omit<typeof INDIA.gratuity, "form" | "rows"> & {
  form: { fields: Labels; options: Record<string, Labels> };
  rows: Labels;
};

// The three calculators' words: each one's slug, title (no site name: it would not fit), the answer llms.txt quotes,
// its link text and its page. {placeholders} are figures the page works out from ./in-labour.ts.
export const IN_LABOUR_META: Record<InLabourKind, LabourWords> = {
  gratuity: INDIA.gratuity,
  hike: { ...INDIA.hike, sources: IN_SOURCES },
  leave: INDIA.leave,
};

export function inLabourPath(kind: InLabourKind): string {
  return payAmountPath(IN_LABOUR_META[kind].slug);
}
