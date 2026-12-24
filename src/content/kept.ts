import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { localizer, type Localize, type PageKey } from "@/i18n/pages";
import { keptAmount } from "@/features/salaries/lib/kept-amounts";
import type { JobSourceId } from "@/features/jobs/lib/types";
import GONE_PAGES from "../data/gone-pages.json";
import KEPT_COMPANIES from "../data/kept-companies.json";
import MOVED_COMPANIES from "../data/moved-companies.json";

// Lost only under the second number, so a company on the edge keeps its address.
const JOBS_FOR_A_PAGE = { start: 10, keep: 8 };
const JOBS_FOR_A_STARTUP = { start: 5, keep: 3 };
// Whole-country registers of small employers nobody looks up in English: no page of their own.
const LOCAL_REGISTERS: ReadonlySet<JobSourceId> = new Set([
  "jobtech",
  "mpsv",
  "trudvsem",
  "taiwanjobs",
]);
// "no-258", "1019": what is left of a name in another alphabet.
const NO_NAME = /^(?:no-)?[\d-]+$/;

// kept-companies.json: slugs by first letter, each with its extra languages ("acme:ep").
const FLAGS: Partial<Record<Locale, string>> = { es: "e", "pt-BR": "p", fr: "f", de: "d" };
let companies: Map<string, string> | null = null;
function keptCompanies(): Map<string, string> {
  companies ??= new Map(
    Object.values(KEPT_COMPANIES).flatMap((line) =>
      line.split(" ").map((item): [string, string] => {
        const [slug = "", flags = ""] = item.split(":");
        return [slug, flags];
      }),
    ),
  );
  return companies;
}

// Google has shown these addresses, so each needs a page even with no open jobs.
export function keptCompanySlugs(locale: Locale): string[] {
  const flag = locale === DEFAULT_LOCALE ? "" : (FLAGS[locale] ?? "-");
  return [...keptCompanies()].flatMap(([slug, flags]) => (flags.includes(flag) ? [slug] : []));
}

export const movedCompanySlugs = (locale: Locale): string[] =>
  (MOVED_COMPANIES as Partial<Record<Locale, string>>)[locale]?.split(" ") ?? [];

export function worthAPage(
  company: {
    slug: string;
    jobs: number;
    startup?: boolean;
    source?: JobSourceId | null;
    sources?: readonly JobSourceId[];
  },
  had = false,
): boolean {
  const { slug, jobs, startup, source, sources = source ? [source] : [] } = company;
  if (jobs <= 0) return false;
  if (keptCompanies().has(slug)) return true;
  if (NO_NAME.test(slug)) return false;
  if (sources.length > 0 && sources.every((id) => LOCAL_REGISTERS.has(id))) return false;
  const least = startup ? JOBS_FOR_A_STARTUP : JOBS_FOR_A_PAGE;
  return jobs >= (had ? least.keep : least.start);
}

// These redirect to the English page, so list only pages that exist in English.
export const gonePages = (locale: Locale): readonly string[] =>
  (GONE_PAGES as Partial<Record<Locale, string[]>>)[locale] ?? [];

const COMPANY = /^\/companies\/([a-z0-9-]+)\/?$/;
const AMOUNT = /^\/salary-to-hourly-calculator\/(\d+)-an?-(hour|month|year)\/?$/;

export function keptIn(locale: Locale, path: string): boolean {
  if (gonePages(locale).includes(path)) return false;
  const company = COMPANY.exec(path);
  if (company)
    return (
      locale === DEFAULT_LOCALE ||
      (keptCompanies()
        .get(company[1]!)
        ?.includes(FLAGS[locale] ?? "-") ??
        false)
    );
  const amount = AMOUNT.exec(path);
  if (!amount) return true;
  const [, n, period] = amount;
  return keptAmount(locale, period === "year" ? `${Number(n) / 1_000}y` : `${n}${period![0]}`);
}

export function keptLinks(locale: Locale, published: ReadonlySet<PageKey>): Localize {
  const href = localizer(locale, published);
  return (to) => (keptIn(locale, /^[^?#]*/.exec(to)![0]) ? href(to) : to);
}
