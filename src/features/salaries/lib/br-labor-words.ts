// Words for Brazil's five labour calculators (src/lean/pages/salary-br-labor.tsx): rescisão, férias, hora extra,
// FGTS and 13º salário, with the salary hub's, the free tools page's and llms.txt's links to them. Portuguese alone:
// the pages have no other language. {placeholders} are figures the page works out from src/features/salaries/lib/br-labor.ts;
// every rule names its law, checked on 2026-12-15 (the sources in src/features/salaries/lib/br-labor.ts).
import DATA from "@/data/salaries/br-labor.json";
import type { LaborKind } from "./br-labor-form";

// Each calculator's slug under /pt-br/salary-to-hourly-calculator (src/lean/paths.ts SALARY_AMOUNT_SLUG).
export const BR_LABOR_SLUG: Record<LaborKind, string> = DATA.slug;

type Link = { text: string; href: string };
type Faq = { question: string; answer: string };

export type LaborWords = {
  title: string;
  description: string;
  eyebrow: string;
  h1: string;
  lead: string;
  form: {
    title: string;
    fields: Record<string, string>;
    options?: Record<string, Record<string, string>>;
    hint?: string;
  };
  rows: Record<string, string>;
  exampleTitle: string;
  exampleSteps: readonly string[];
  rulesTitle: string;
  rulesIntro?: string;
  rulesHead: readonly string[];
  // Each row's cells; the FGTS page builds its saque-aniversário table from the law's annex instead.
  rules: readonly (readonly string[])[];
  faq: readonly Faq[];
  sources: readonly Link[];
  // The link to this calculator from the hub, the free tools page and the other calculators, and its line there.
  link: string;
  linkText: string;
};

export const BR_LABOR_COMMON = DATA.common;

export const BR_LABOR_WORDS: Record<LaborKind, LaborWords> = DATA.words;
