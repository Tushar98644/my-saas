import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { localizedPath, pageKey } from "@/i18n/pages";
import { publishedLocales } from "@/i18n/publish";
import { isListedSystem, lettersOf } from "@/features/jobs/lib/companies/company-directory";
import type { CompanyEntry, StartupSlice } from "@/features/jobs/lib/companies/public-pages";
import { indexable, startupFacets } from "@/features/jobs/lib/companies/public-pages-load";
import {
  SEO_PATHS,
  companyLetterPath,
  companyPath,
  startupFacetPath,
  systemCompaniesPath,
} from "@/content/paths";
import { keptIn } from "@/content/kept";
import { absoluteUrl } from "./urls";

// The job and company pages' own sitemaps, beside /sitemap.xml: they change every day, the site's pages don't.
export const JOB_SITEMAPS = {
  index: "/sitemaps/index.xml",
  startupJobs: "/sitemaps/startup-jobs.xml",
  companies: "/sitemaps/companies.xml",
  // A finished file in R2 (src/features/jobs/lib/files/job-lists.ts), like the pages it lists.
  jobLists: "/sitemaps/jobs.xml",
} as const;

export type SitemapEntry = {
  url: string;
  lastModified: string;
  languages?: Record<string, string>;
};

const day = (ms: number) => new Date(ms).toISOString().slice(0, 10);

// A company page changes a little most days. A lastmod that moves once a week (the Monday, UTC, that starts the week
// of the newest job) brings crawlers, and IndexNow, which submits pages whose lastmod moved, back weekly, not daily.
export function weekOf(ms: number): string {
  const date = new Date(ms);
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
  return day(date.getTime());
}

function languagesOf(path: string, locales: readonly Locale[]): Record<string, string> | undefined {
  if (locales.length < 2) return undefined;
  const languages: Record<string, string> = {};
  for (const locale of locales) languages[locale] = absoluteUrl(localizedPath(locale, path));
  languages["x-default"] = absoluteUrl(path);
  return languages;
}

// Each path in English first, then every other language it is published in.
async function inEveryLanguage(
  pages: readonly { path: string; lastModified: string }[],
  withLanguages: boolean,
): Promise<SitemapEntry[]> {
  const locales = await publishedLocales(
    pageKey(pages[0]?.path ?? SEO_PATHS.startupJobs) ?? SEO_PATHS.startupJobs,
  );
  const entry = (page: (typeof pages)[number], locale: Locale): SitemapEntry => ({
    url: absoluteUrl(localizedPath(locale, page.path)),
    lastModified: page.lastModified,
    ...(withLanguages ? { languages: languagesOf(page.path, locales) } : {}),
  });
  const english = pages.map((page) => entry(page, DEFAULT_LOCALE));
  const translated = locales
    .filter((locale) => locale !== DEFAULT_LOCALE)
    .flatMap((locale) =>
      pages.filter((page) => keptIn(locale, page.path)).map((page) => entry(page, locale)),
    );
  return [...english, ...translated];
}

// The hub and every facet with an open job, then the hiring report, in English only.
export async function startupJobsSitemap(hub: (StartupSlice & { builtAt: number }) | null) {
  const lastModified = day(hub?.jobs[0]?.postedAt ?? hub?.builtAt ?? Date.now());
  const facets = hub ? startupFacets(hub).filter((facet) => indexable(facet.n)) : [];
  const pages = await inEveryLanguage(
    [
      { path: SEO_PATHS.startupJobs, lastModified },
      ...facets.map((facet) => ({ path: startupFacetPath(facet.slug), lastModified })),
    ],
    true,
  );
  const report = {
    url: absoluteUrl(SEO_PATHS.hiringReport),
    lastModified: day(hub?.builtAt ?? Date.now()),
  };
  return hub && hub.total > 0 ? [...pages, report] : pages;
}

// The index, then every company with an open job, each in every language. A company's own page names its
// other languages, so its lines here carry no language links: they would make the file five times as long.
export async function companiesSitemap(
  companies: readonly CompanyEntry[] | null,
  builtAt: number = Date.now(),
) {
  const listed = (companies ?? []).filter((company) => indexable(company.jobs));
  const newest = listed.reduce((at, company) => Math.max(at, company.newest), 0);
  const lastModified = weekOf(newest || builtAt);
  // The A to Z directory's letters and the hiring-system lists that have a company, beside the hub.
  const systems = new Set(
    listed.flatMap((company) => company.sources.slice(0, 1).filter(isListedSystem)),
  );
  const index = await inEveryLanguage(
    [
      { path: SEO_PATHS.companies, lastModified },
      ...lettersOf(listed.map((company) => company.slug)).map((letter) => ({
        path: companyLetterPath(letter),
        lastModified,
      })),
      ...[...systems].sort().map((system) => ({ path: systemCompaniesPath(system), lastModified })),
    ],
    true,
  );
  const pages = listed.map((company) => ({
    path: companyPath(company.slug),
    lastModified: weekOf(company.newest || builtAt),
  }));
  return [...index, ...(pages.length > 0 ? await inEveryLanguage(pages, false) : [])];
}

const escapeXml = (text: string) =>
  text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");

export function urlsetXml(entries: readonly SitemapEntry[]): string {
  const urls = entries.map((entry) => {
    const links = Object.entries(entry.languages ?? {}).map(
      ([language, href]) =>
        `<xhtml:link rel="alternate" hreflang="${escapeXml(language)}" href="${escapeXml(href)}" />`,
    );
    return `<url>\n<loc>${escapeXml(entry.url)}</loc>\n${links.map((link) => `${link}\n`).join("")}<lastmod>${entry.lastModified}</lastmod>\n</url>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${urls.join("\n")}\n</urlset>\n`;
}

export function sitemapIndexXml(urls: readonly string[], lastModified: string): string {
  const items = urls.map(
    (url) =>
      `<sitemap>\n<loc>${escapeXml(url)}</loc>\n<lastmod>${lastModified}</lastmod>\n</sitemap>`,
  );
  return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items.join("\n")}\n</sitemapindex>\n`;
}

export const xmlResponse = (body: string) =>
  new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8" } });

export const today = () => day(Date.now());
