import {
  applicationLimit,
  FREE_JOB_MATCHES,
  FREE_TEMPLATES,
  PLANS,
  PRICES_USD,
  resumeLimit,
} from "@/config/plans";
import ENGLISH from "@/data/compare/en.json";
import { type Format, formatFor } from "@/i18n/intl";
import type { PluralForms } from "@/i18n/types";
import { HIRING_SYSTEMS } from "@/features/jobs/lib/ats/systems";
import { TEMPLATE_INFO } from "@/features/resume/lib/pdf/templates";
import { TEMPLATE_IDS } from "@/features/resume/lib/schema";
import { fillWords } from "./words";

type CompareSource = { label: string; url: string };
// The answer is 2 to 4 words that stand alone; the detail adds to it without repeating it.
export type CompareCell = { answer: string; detail?: string };
type CompareRow = { label: string; otto: CompareCell; them: CompareCell };
export type CompareNote = { title: string; text: string };

export type Competitor = {
  slug: string;
  name: string;
  site: string;
  summary: string;
  rows: readonly CompareRow[];
  strengths: readonly string[];
  // Each difference rests on a fact about the other product from its cited pages.
  differences: readonly CompareNote[];
  // Plain facts about Otto that say nothing about the other product.
  extras: readonly CompareNote[];
  // Both finish "Pick <name> if …", so each starts in lower case.
  pickThem: string;
  pickOtto: string;
  sources: readonly CompareSource[];
  // The day every fact about this product was read from its own pages.
  checked: string;
  // Set when the product's site shows each country its own prices; the ones here were shown in India.
  pricedByCountry?: boolean;
  // Set when the facts are as the product's own pages listed them that month, not read on the day in checked.
  asListed?: boolean;
  // The paid plan's price for one month in US dollars, as its pricing page shows it, said on the page's first screen
  // beside Otto's free check. Only for a plain monthly price (not weekly, yearly or by country). checked is the day
  // it was read when that's later than the product's own checked day.
  monthly?: { plan: string; usd: number; checked?: string };
  // English search title and description shaped like what buyers search ("<name> free plan and pricing");
  // without them, or in another language, the page uses the "<name> alternative" pattern.
  search?: { title: string; description: string };
};

type Shared = CompareNote | string;

// src/data/compare/<locale>.json. otto and notes are what several products share: a row's otto cell, and a string in
// differences or extras, is a name from there. Texts hold compareValues() as {proMonthly} or {usd:29}.
export type CompareFile<Product = { sources: readonly { label: string }[] }> = {
  counts: Record<string, PluralForms>;
  otto: Record<string, CompareCell>;
  notes: Record<string, CompareNote>;
  products: Record<
    string,
    Omit<Product, "slug" | "rows" | "differences" | "extras"> & {
      rows: readonly { label: string; otto: string; them: CompareCell }[];
      differences: readonly Shared[];
      extras: readonly Shared[];
    }
  >;
};

// Otto's own numbers and prices, already in the page's language.
function compareValues(format: Format, counts: CompareFile["counts"]) {
  const usd = (amount: number | string) =>
    format.currency(Number(amount), "USD", { trailingZeroDisplay: "stripIfInteger" });
  const plural = (name: string, count: number) =>
    counts[name] ? format.plural(counts[name], count) : "";
  return {
    usd,
    number: (value: string) => format.number(Number(value)),
    // A long date, from "2026-06-18".
    date: (day: string) =>
      format.date(new Date(`${day}T00:00:00Z`), { dateStyle: "long", timeZone: "UTC" }),
    freeFormats: format.list(
      FREE_TEMPLATES.map((id) => TEMPLATE_INFO[id].name),
      { type: "conjunction" },
    ),
    systemCount: format.number(Object.keys(HIRING_SYSTEMS).length),
    fixes: format.number(PLANS.free.limits.fix),
    freeJobMatches: format.number(FREE_JOB_MATCHES),
    freeResumes: plural("freeResumes", resumeLimit("free")),
    freeApplications: plural("freeApplications", applicationLimit("free")),
    proApplications: format.number(applicationLimit("pro")),
    proMonthly: usd(PRICES_USD.pro.month),
    proWeek: usd(PRICES_USD.pro.week),
    proThreeMonths: usd(PRICES_USD.pro["3month"]),
    templateCount: format.number(TEMPLATE_IDS.length),
    freeTemplateCount: format.number(FREE_TEMPLATES.length),
    reziPro: usd(REZI_PRO_USD),
  };
}

export function productsOf<Product>(file: CompareFile<Product>, format: Format) {
  const { otto, notes, products } = fillWords(file, compareValues(format, file.counts));
  const note = (item: Shared) => (typeof item === "string" ? notes[item]! : item);
  return Object.entries(products).map(([slug, product]) => ({
    slug,
    ...product,
    rows: product.rows.map((row) => ({ ...row, otto: otto[row.otto]! })),
    differences: product.differences.map(note),
    extras: product.extras.map(note),
  }));
}

const REZI_PRO_USD = ENGLISH.products.rezi.monthly.usd;

export const COMPETITORS: readonly Competitor[] = productsOf<Competitor>(ENGLISH, formatFor("en"));

// Newest first, so the index and the full text name the latest check.
export const COMPETITORS_CHECKED = COMPETITORS.map((competitor) => competitor.checked)
  .sort()
  .at(-1)!;

export function compareTitle(competitor: Pick<Competitor, "name">): string {
  return `Otto Sensei vs ${competitor.name}`;
}

export function ottoReasons(competitor: Competitor): readonly CompareNote[] {
  return [...competitor.differences, ...competitor.extras];
}
