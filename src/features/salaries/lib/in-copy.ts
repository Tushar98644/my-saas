import INDIA from "@/data/salaries/india.json";
import { fmt } from "@/i18n/fmt";
import { payAmountPath } from "./amounts";
import type { InLabourKind } from "./in-labour";
import { IN_RULES, IN_TAX_YEAR, inHand, LAKH, lpaSlug, rupees } from "./in-tax";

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
export const IN_LINKS_TITLE = hub.linksTitle;
export const IN_HUB_META = {
  title: fmt(hub.title, { taxYear: IN_TAX_YEAR }),
  description: fmt(hub.description, { taxYear: IN_TAX_YEAR }),
};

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

export function lpaName(lpa: number): string {
  return `${lpa} LPA`;
}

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

export const IN_LABOUR_META: Record<InLabourKind, LabourWords> = {
  gratuity: INDIA.gratuity,
  hike: { ...INDIA.hike, sources: IN_SOURCES },
  leave: INDIA.leave,
};

export function inLabourPath(kind: InLabourKind): string {
  return payAmountPath(IN_LABOUR_META[kind].slug);
}
