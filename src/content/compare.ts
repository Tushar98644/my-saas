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

type CompareSource = { label: string; url: string; checked?: string };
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
  differences: readonly CompareNote[];
  extras: readonly CompareNote[];
  // Both finish "Pick <name> if …", so each starts in lower case.
  pickThem: string;
  pickOtto: string;
  sources: readonly CompareSource[];
  checked: string;
  pricedByCountry?: boolean;
  asListed?: boolean;
  // US dollars a month; only for a plain monthly price, not weekly, yearly or by country.
  monthly?: { plan: string; usd: number; checked?: string };
  search?: { title: string; description: string };
  worth?: Worth;
};

// Facts come from the product's own pages; what they don't say, the text leaves out.
export type Worth = {
  checked: string;
  title: string;
  lead: string;
  rival: string;
  heading: string;
  notes: readonly CompareNote[];
  sources: readonly CompareSource[];
};

type Shared = CompareNote | string;

// Strings in otto, differences and extras are names from the shared otto and notes.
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

function compareValues(format: Format, counts: CompareFile["counts"]) {
  const usd = (amount: number | string) =>
    format.currency(Number(amount), "USD", { trailingZeroDisplay: "stripIfInteger" });
  const plural = (name: string, count: number) =>
    counts[name] ? format.plural(counts[name], count) : "";
  return {
    usd,
    number: (value: string) => format.number(Number(value)),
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

export const compareUpdated = ({ checked, worth }: Competitor): string =>
  worth && worth.checked > checked ? worth.checked : checked;

export function compareSources({
  sources,
  worth,
  checked,
}: Competitor): (CompareSource & { checked: string })[] {
  const read = [...sources, ...(worth?.sources ?? [])].map(
    (source) => [source.url, { ...source, checked: source.checked ?? checked }] as const,
  );
  return [...new Map(read).values()];
}

export const COMPETITORS_CHECKED = COMPETITORS.map(compareUpdated).sort().at(-1)!;

export function compareTitle(competitor: Pick<Competitor, "name">): string {
  return `Otto Sensei vs ${competitor.name}`;
}

export function ottoReasons(competitor: Competitor): readonly CompareNote[] {
  return [...competitor.differences, ...competitor.extras];
}
