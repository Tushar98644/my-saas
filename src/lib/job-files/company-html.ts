import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { ENABLED_LOCALES, localeSegment, type Locale } from "@/i18n/config";
import { isPublished } from "@/i18n/publish";
import type { LeanAssets } from "@/lean/assets";
import { companyRoute, renderCompany } from "@/lean/pages/company";
import { renderNotFound } from "@/lean/pages/not-found";
import { LEAN_ASSET_DIR, LIVE_SCRIPT } from "@/lean/paths";
import { decodeJson, encodeJson } from "@/lib/job-feed/company-page-files";
import type { CompanyPageData } from "@/lib/job-feed/company-pages";
import { companyPath } from "@/lib/seo-pages/paths";
import type { FileSink } from "./sink";
import { IMMUTABLE } from "./layout";

// Company pages as finished HTML files in the public bucket (docs/job-files.md "Finished company pages"). With
// COMPANY_PAGES_URL set, next.config.ts rewrites /companies/<slug> to them on the CDN, so a visit, a person's or a
// crawler's, runs no function: on 2026-12-19 these pages were 18K of the site's 21K function calls in 12 hours at
// ~20 ms of billed CPU each, while drawing one takes under 1 ms here.

export const PAGE_PREFIX = "pages/company";
export const ASSET_PREFIX = "pages/assets";
// Private: which page was written when, and what it held.
export const MANIFEST = "company-html/manifest.br";
export const PAGE_CACHE = "public, max-age=3600, s-maxage=259200, stale-while-revalidate=86400";
// R2's free plan takes 1M writes a month and the job files use about 320K, so a day writes at most this many pages
// (180K a month): the new ones first, then the changed ones written longest ago.
export const PAGES_A_DAY = 6_000;

type Written = [hash: string, day: number];
export type Manifest = { live: number; assets: string[]; pages: Record<string, Written> };
export type CompanyHtmlStats = {
  companies: number;
  pages: number;
  written: number;
  waiting: number;
  gone: number;
  bytes: number;
};

// Cloudflare swaps an email link in any page it serves for one of its own (/cdn-cgi/…), which is a dead link once the
// page is shown at the site's address. Its own marks tell it to leave the link alone.
const keepEmails = (html: string) =>
  html.replace(/<a [^>]*href="?mailto:[\s\S]*?<\/a>/g, "<!--email_off-->$&<!--/email_off-->");

const DAY = 24 * 60 * 60 * 1_000;
const hashOf = (html: string) => createHash("sha256").update(html).digest("base64url").slice(0, 16);
export const pageKey = (locale: Locale, slug: string) => `${localeSegment(locale)}/${slug}`;
export const pageFile = (key: string) => `${PAGE_PREFIX}/${key}.html`;

const TYPES: Record<string, string> = {
  css: "text/css; charset=utf-8",
  js: "text/javascript; charset=utf-8",
  svg: "image/svg+xml",
  woff2: "font/woff2",
  webp: "image/webp",
  png: "image/png",
};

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
  },
): Promise<CompanyHtmlStats> {
  const assets = { ...built, js: LIVE_SCRIPT };
  const last: Manifest = previous
    ? decodeJson<Manifest>(previous)
    : { live: 0, assets: [], pages: {} };
  // A half-read store would turn thousands of good pages into "not found" ones.
  if (companies.size === 0 || companies.size < last.live / 2)
    throw new Error(
      `company pages: ${companies.size} companies read, ${last.live} had pages last time; nothing was written.`,
    );

  const locales: Locale[] = [];
  const sample = companyPath(companies.keys().next().value as string);
  for (const locale of ENABLED_LOCALES) if (await isPublished(locale, sample)) locales.push(locale);

  const bySegment = new Map(locales.map((locale) => [localeSegment(locale), locale]));
  const missing = new Map<Locale, string>();
  for (const locale of locales)
    missing.set(locale, keepEmails(await renderNotFound(locale, companyRoute(locale), assets)));
  // A company that is gone keeps its address: the site's own "not found" page, which search engines are told to drop.
  const draw = async (key: string): Promise<string | null> => {
    const cut = key.indexOf("/");
    const locale = bySegment.get(key.slice(0, cut));
    if (!locale) return null;
    const company = companies.get(key.slice(cut + 1));
    return company
      ? keepEmails(await renderCompany(locale, company, assets, { alerts }))
      : (missing.get(locale) ?? null);
  };

  const keys = locales.flatMap((locale) =>
    [...companies.keys()].map((slug) => pageKey(locale, slug)),
  );
  const current = new Set(keys);
  const dropped = Object.keys(last.pages).filter((key) => !current.has(key));
  const fresh: string[] = [];
  const changed: string[] = [];
  for (const key of [...keys, ...dropped]) {
    const html = await draw(key);
    if (html === null) continue;
    const before = last.pages[key];
    if (!before) fresh.push(key);
    else if (before[0] !== hashOf(html)) changed.push(key);
  }
  // Sorting is stable, so pages written on the same day keep English first.
  changed.sort((a, b) => last.pages[a]![1] - last.pages[b]![1]);
  const wanted = [...fresh, ...changed];
  const chosen = wanted.slice(0, limit);

  // Every file a page links to goes up before the page: a deploy drops the names its own build didn't make.
  const folder = path.join(publicDir, LEAN_ASSET_DIR);
  const names = (await readdir(folder)).filter(
    (name) => TYPES[path.extname(name).slice(1)] && `/${LEAN_ASSET_DIR}/${name}` !== LIVE_SCRIPT,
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
    newAssets.map(([name, bytes]) =>
      sink.put("public", `${ASSET_PREFIX}/${name}`, bytes, {
        type: TYPES[path.extname(name).slice(1)],
        cache: IMMUTABLE,
      }),
    ),
  );

  const day = Math.floor(now / DAY);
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
  const manifest: Manifest = {
    live: companies.size,
    assets: [...new Set([...last.assets, ...names])],
    pages,
  };
  // Last, so a run that stops half way writes those pages again rather than losing track of them.
  await sink.put("private", MANIFEST, encodeJson(manifest, 5));
  return {
    companies: companies.size,
    pages: Object.keys(pages).length,
    written: chosen.length,
    waiting: wanted.length - chosen.length,
    gone: dropped.length,
    bytes,
  };
}
