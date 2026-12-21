import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { localizer, type Localize, type PageKey } from "@/i18n/pages";
import { keptAmount } from "@/features/salaries/lib/kept-amounts";
import KEPT_COMPANIES from "./kept-companies.json";

// Which pages of the two big sets, companies and salary amounts, are worth having. A company's page is in English; a
// translation, or an amount, that nobody was ever shown has none (owner decision 2026-12-20). Links, hreflang, the
// sitemaps and the builds all ask here, through isPublished (src/i18n/publish.ts) and keptLinks.

// A company gets a page once it has this many open jobs, and loses it under the second number, so one that goes back
// and forth by a job or two keeps its address. One on the kept list has its page while it has any open job.
export const JOBS_FOR_A_PAGE = 5;
export const JOBS_TO_KEEP_IT = 3;

// kept-companies.json: slugs by first letter, each with the languages it is also kept in ("acme:ep").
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

// Every company address Google has shown, by language: each needs a page even when its company has no open jobs.
export function keptCompanySlugs(locale: Locale): string[] {
  const flag = locale === DEFAULT_LOCALE ? "" : (FLAGS[locale] ?? "-");
  return [...keptCompanies()].flatMap(([slug, flags]) => (flags.includes(flag) ? [slug] : []));
}

export function worthAPage({ slug, jobs }: { slug: string; jobs: number }, had = false): boolean {
  if (jobs <= 0) return false;
  return jobs >= (had ? JOBS_TO_KEEP_IT : JOBS_FOR_A_PAGE) || keptCompanies().has(slug);
}

const COMPANY = /^\/companies\/([a-z0-9-]+)\/?$/;
const AMOUNT = /^\/salary-to-hourly-calculator\/(\d+)-an?-(hour|month|year)\/?$/;

// Whether a language has this page (its path without the language). English has every company's here: whether one has a
// page at all is worthAPage's question.
export function keptIn(locale: Locale, path: string): boolean {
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

// localizer for pages that link to companies or amounts: one this language doesn't have is linked in English.
export function keptLinks(locale: Locale, published: ReadonlySet<PageKey>): Localize {
  const href = localizer(locale, published);
  return (to) => (keptIn(locale, /^[^?#]*/.exec(to)![0]) ? href(to) : to);
}
