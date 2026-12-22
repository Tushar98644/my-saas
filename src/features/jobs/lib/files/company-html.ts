import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { DEFAULT_LOCALE, ENABLED_LOCALES, localeSegment, type Locale } from "@/i18n/config";
import { localizedPath } from "@/i18n/pages";
import { loadMessages } from "@/i18n/messages";
import { publishedPages } from "@/i18n/publish";
import type { LeanAssets } from "@/lean/assets";
import { companyRoute, renderCompany } from "@/lean/pages/company";
import { renderNotFound } from "@/lean/pages/not-found";
import { LEAN_ASSET_DIR, LIVE_SCRIPT } from "@/lean/paths";
import { cdnKeyOf, filesOnCdn } from "@/lean/served";
import { sheetInside } from "@/lean/sheet";
import { decodeJson, encodeJson } from "@/features/jobs/lib/companies/company-page-files";
import type { CompanyPageData } from "@/features/jobs/lib/companies/company-pages";
import { absoluteUrl } from "@/lib/seo/urls";
import { keptCompanySlugs, keptIn, worthAPage } from "@/content/kept";
import { companyPath, companyViewPath, SEO_PATHS } from "@/content/paths";
import { contentType } from "@/lib/r2/content-type";
import type { FileSink } from "./sink";
import { IMMUTABLE, LIVE_PAGES } from "./layout";

// Company pages as finished HTML files in the public bucket (docs/job-files.md "Finished company pages"). With
// COMPANY_PAGES_URL set, next.config.ts rewrites /companies/<slug> to them on the CDN, so a visit, a person's or a
// crawler's, runs no function: on 2026-12-19 these pages were 18K of the site's 21K function calls in 12 hours at
// ~20 ms of billed CPU each, while drawing one takes under 1 ms here.

export const PAGE_PREFIX = "pages/company";
export const ASSET_PREFIX = "pages/assets";
// Private: which page was written when, and what it held.
export const MANIFEST = "company-html/manifest.br";
export const PAGE_CACHE = "public, max-age=3600, s-maxage=259200, stale-while-revalidate=86400";
// A day writes at most this many pages: new ones first, then those of companies that went or came back, then the
// changed ones that have waited longest for their turn. Nearly every company gains or loses a job most days, so a
// changed page rests between writes: a big employer's for 3 days, the others' for a week.
export const PAGES_A_DAY = 1_500;
const REST_DAYS = 7;
const BUSY_REST_DAYS = 3;
const BUSY_JOBS = 50;

type Written = [hash: string, day: number];
export type Manifest = {
  live: number;
  assets: string[];
  pages: Record<string, Written>;
  // The slugs of LIVE_PAGES; absent before 2026-12-20, when every written page was one.
  on?: string[];
};
export type CompanyHtmlStats = {
  companies: number;
  // Companies with a page of their own, and the pages in every language.
  on: number;
  pages: number;
  written: number;
  waiting: number;
  gone: number;
  bytes: number;
};

// Cloudflare swaps an email link in any page it serves for one of its own (/cdn-cgi/…), which is a dead link once the
// page is shown at the site's address. Its own marks tell it to leave the link alone.
export const keepEmails = (html: string) =>
  html.replace(/<a [^>]*href="?mailto:[\s\S]*?<\/a>/g, "<!--email_off-->$&<!--/email_off-->");

const DAY = 24 * 60 * 60 * 1_000;
// A page's "Updated" day (company.tsx Updated, its only <time>) is the day its row was built, so it moves every day:
// a page counts as changed only when the rest of it does, and keeps the day it last really changed. With the day in
// the hash every page changed daily: 6,000 writes a day and 13,000 more waiting (2026-12-21).
const withoutDay = (html: string) =>
  html.replace(/<time datetime="?\d{4}-\d{2}-\d{2}"?>[^<]*<\/time>/gi, "<time></time>");
const hashOf = (html: string) =>
  createHash("sha256").update(withoutDay(html)).digest("base64url").slice(0, 16);
export const pageKey = (locale: Locale, slug: string) => `${localeSegment(locale)}/${slug}`;
export const pageFile = (key: string) => `${PAGE_PREFIX}/${key}.html`;

// Every company page Google has shown to someone. An address with no file is Cloudflare's own "Object not found",
// so each of these has one, with or without open jobs.
export const shownPages = (): string[] =>
  ENABLED_LOCALES.flatMap((locale) =>
    keptCompanySlugs(locale).map((slug) => pageKey(locale, slug)),
  );

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

// The page left at an address that lost its own: it sends a visitor, and a search engine, on to the one that stays.
export function movedPage(locale: Locale, name: string, path: string): string {
  const to = escape(absoluteUrl(path));
  return (
    `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><title>${escape(name)}</title>` +
    `<link rel="canonical" href="${to}"><meta http-equiv="refresh" content="0; url=${to}"></head>` +
    `<body><p><a href="${to}">${escape(name)}</a></p></body></html>`
  );
}

export async function exportCompanyHtml(
  sink: FileSink,
  {
    companies,
    assets: built,
    previous,
    publicDir = path.join(process.cwd(), "public"),
    alerts,
    now = Date.now(),
    limit = PAGES_A_DAY,
    shown = [],
  }: {
    companies: ReadonlyMap<string, CompanyPageData>;
    assets: LeanAssets;
    // The last run's manifest file, or null on the first run.
    previous: Uint8Array | null;
    publicDir?: string;
    // Whether pages carry the job alert's email box.
    alerts: boolean;
    now?: number;
    limit?: number;
    // Pages that must be there even when their company has no open jobs (shownPages).
    shown?: readonly string[];
  },
): Promise<CompanyHtmlStats> {
  const assets = { ...built, js: LIVE_SCRIPT };
  const styled = await sheetInside(assets, publicDir);
  const inside = (html: string) => filesOnCdn(styled(html));
  const last: Manifest = previous
    ? decodeJson<Manifest>(previous)
    : { live: 0, assets: [], pages: {} };
  // A half-read store would turn thousands of good pages into "not found" ones.
  if (companies.size === 0 || companies.size < last.live / 2)
    throw new Error(
      `company pages: ${companies.size} companies read, ${last.live} had pages last time; nothing was written.`,
    );

  const locales: Locale[] = [];
  for (const locale of ENABLED_LOCALES)
    if ((await publishedPages(locale)).has("/companies")) locales.push(locale);

  // Which companies have a page at all (kept.ts): what has one now keeps it a little longer.
  const english = `${localeSegment(DEFAULT_LOCALE)}/`;
  const onBefore = new Set(
    last.on ??
      Object.keys(last.pages).flatMap((key) =>
        key.startsWith(english) ? [key.slice(english.length)] : [],
      ),
  );
  const wanted = new Set(
    [...companies.values()]
      .filter((company) => worthAPage(company, onBefore.has(company.slug)))
      .map((company) => company.slug),
  );

  const bySegment = new Map(locales.map((locale) => [localeSegment(locale), locale]));
  const missing = new Map<Locale, string>();
  for (const locale of locales) {
    const t = await loadMessages(locale, "jobPages");
    const link = { label: t.hub.allCompanies, path: SEO_PATHS.companies };
    const html = await renderNotFound(locale, companyRoute(locale), assets, { ...t.noJobs, link });
    missing.set(locale, keepEmails(inside(html)));
  }
  // An address that lost its page sends on: a translation to the English page, a company with too few jobs to the
  // board's own view of it. One with no jobs says so, and search engines are told to drop it.
  const draw = async (key: string): Promise<string | null> => {
    const cut = key.indexOf("/");
    const locale = bySegment.get(key.slice(0, cut));
    if (!locale) return null;
    const slug = key.slice(cut + 1);
    const company = companies.get(slug);
    if (!company || company.jobs <= 0) return missing.get(locale) ?? null;
    if (!wanted.has(slug))
      return movedPage(locale, company.name, localizedPath(locale, companyViewPath(slug)));
    if (!keptIn(locale, companyPath(slug)))
      return movedPage(locale, company.name, companyPath(slug));
    const related = company.related?.filter((other) => wanted.has(other.slug));
    const html = await renderCompany(locale, { ...company, related }, assets, { alerts });
    return keepEmails(inside(html));
  };

  const keys = locales.flatMap((locale) =>
    [...wanted]
      .filter((slug) => keptIn(locale, companyPath(slug)))
      .map((slug) => pageKey(locale, slug)),
  );
  const current = new Set(keys);
  const dropped = Object.keys(last.pages).filter((key) => !current.has(key));
  const closed = shown.filter((key) => !current.has(key) && !last.pages[key]);
  const day = Math.floor(now / DAY);
  const fresh: string[] = [];
  const turned: string[] = [];
  const changed: [key: string, turns: number][] = [];
  for (const key of [...keys, ...dropped, ...closed]) {
    const html = await draw(key);
    if (html === null) continue;
    const before = last.pages[key];
    if (!before) fresh.push(key);
    else if (before[0] === hashOf(html)) continue;
    else {
      const slug = key.slice(key.indexOf("/") + 1);
      // A company that lost its page, or is back and has one saying it has no jobs: neither rests.
      if (!current.has(key) || !onBefore.has(slug)) turned.push(key);
      else {
        const rest = companies.get(slug)!.jobs >= BUSY_JOBS ? BUSY_REST_DAYS : REST_DAYS;
        const turns = (day - before[1]) / rest;
        if (turns >= 1) changed.push([key, turns]);
      }
    }
  }
  // Sorting is stable, so pages that waited as long keep English first.
  changed.sort((a, b) => b[1] - a[1]);
  const due = [...fresh, ...turned, ...changed.map(([key]) => key)];
  const chosen = due.slice(0, limit);

  // Every file a page links to goes up before the page: a deploy drops the names its own build didn't make.
  const folder = path.join(publicDir, LEAN_ASSET_DIR);
  const names = (await readdir(folder)).filter(
    (name) => contentType(name) && `/${LEAN_ASSET_DIR}/${name}` !== LIVE_SCRIPT,
  );
  const had = new Set(last.assets);
  const newAssets = await Promise.all(
    names
      .filter((name) => !had.has(name))
      .map(async (name) => [name, await readFile(path.join(folder, name))] as const),
  );
  const average = 14 * 1024;
  await sink.begin(
    newAssets.reduce((sum, [, bytes]) => sum + bytes.length, 0) + fresh.length * average,
    newAssets.length + chosen.length,
  );
  await Promise.all(
    // Under both names: pages written before the CDN's address was used still ask for the first.
    newAssets.flatMap(([name, bytes]) =>
      [`${ASSET_PREFIX}/${name}`, cdnKeyOf(name)].map((key) =>
        sink.put("public", key, bytes, { type: contentType(name), cache: IMMUTABLE }),
      ),
    ),
  );

  const pages = { ...last.pages };
  let bytes = 0;
  // In parts, so thousands of pages are never in memory together.
  for (let start = 0; start < chosen.length; start += 256)
    await Promise.all(
      chosen.slice(start, start + 256).map(async (key) => {
        const html = (await draw(key))!;
        const body = Buffer.from(html);
        await sink.put("public", pageFile(key), body, {
          type: "text/html; charset=utf-8",
          cache: PAGE_CACHE,
        });
        bytes += body.length;
        pages[key] = [hashOf(html), day];
      }),
    );
  const written = new Set(chosen);
  const on = [...wanted]
    .filter((slug) => onBefore.has(slug) || written.has(`${english}${slug}`))
    .sort((a, b) => (a < b ? -1 : 1));
  await sink.put("private", LIVE_PAGES, encodeJson(on, 5));
  const manifest: Manifest = {
    on,
    live: companies.size,
    assets: [...new Set([...last.assets, ...names])],
    pages,
  };
  // Last, so a run that stops half way writes those pages again rather than losing track of them.
  await sink.put("private", MANIFEST, encodeJson(manifest, 5));
  return {
    companies: companies.size,
    on: on.length,
    pages: keys.length,
    written: chosen.length,
    waiting: due.length - chosen.length,
    gone: dropped.length + closed.length,
    bytes,
  };
}
