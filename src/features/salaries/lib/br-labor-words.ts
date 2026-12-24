import DATA from "@/data/salaries/br-labor.json";
import type { LaborKind } from "./br-labor-form";

export const BR_LABOR_SLUG: Record<LaborKind, string> = DATA.slug;

type Link = { text: string; href: string };
type Faq = { question: string; answer: string };

export type LaborWords = {
  title: string;
  description: string;
  h1: string;
  lead: string;
  form: {
    title: string;
    fields: Record<string, string>;
    options?: Record<string, Record<string, string>>;
    hints: Record<string, string>;
  };
  rows: Record<string, string>;
  exampleTitle: string;
  exampleSteps: readonly string[];
  rulesTitle: string;
  rulesIntro?: string;
  rulesHead: readonly string[];
  rules: readonly (readonly string[])[];
  faq: readonly Faq[];
  sources: readonly Link[];
  link: string;
  linkText: string;
};

export const BR_LABOR_COMMON = DATA.common;

export const BR_LABOR_WORDS: Record<LaborKind, LaborWords> = DATA.words;
