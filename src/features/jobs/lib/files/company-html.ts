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
import { LEAN_ASSET_DIR, LEAN_ASSET_PREFIX, LIVE_SCRIPT } from "@/lean/paths";
import { cdnKeyOf, filesOnCdn, keepEmails } from "@/lean/served";
import { sheetInside } from "@/lean/sheet";
import type { CompanyAbout } from "@/features/companies/lib/facts/types";
import { decodeJson, encodeJson } from "@/features/jobs/lib/companies/company-page-files";
import type { CompanyPageData } from "@/features/jobs/lib/companies/company-pages";
import { PICTURES_PREFIX } from "@/lib/assets/pictures-version";
import { absoluteUrl } from "@/lib/seo/urls";
import { keptCompanySlugs, keptIn, movedCompanySlugs, worthAPage } from "@/content/kept";
import { companyPath, companyViewPath, SEO_PATHS } from "@/content/paths";
import { contentType } from "@/lib/r2/content-type";
import type { FileSink } from "./sink";
import { IMMUTABLE, LIVE_PAGES } from "./layout";

// Finished files on the CDN: drawn per visit, these pages were most of the site's function calls.

export const PAGE_PREFIX = "pages/company";
export const ASSET_PREFIX = "pages/assets";
export const MANIFEST = "company-html/manifest.br";
export const PAGE_CACHE = "public, max-age=3600, s-maxage=259200, stale-while-revalidate=86400";
// Nearly every company gains or loses a job most days, so a changed page rests between writes.
export const PAGES_A_DAY = 750;
// Of the changed pages a day has room for, the share kept for those Google has shown.
const SHOWN_SHARE = 2 / 3;
const REST_DAYS = 7;
const BUSY_REST_DAYS = 3;
const BUSY_JOBS = 50;
// Raise it when a change of the page must show soon: those Google shows then go first.
const LOOK = 2;

type Written = [hash: string, day: number, look?: number];
export type Manifest = {
  live: number;
  assets: string[];
  pages: Record<string, Written>;
  on?: string[];
};
export type CompanyHtmlStats = {
  companies: number;
  on: number;
  pages: number;
  written: number;
  waiting: number;
  gone: number;
  bytes: number;
  files: number;
  taken: number;
};

const DAY = 24 * 60 * 60 * 1_000;
// The "Updated" day moves daily: in the hash, it would have every page written every day.
const withoutDay = (html: string) =>
  html.replace(/<time datetime="?\d{4}-\d{2}-\d{2}"?>[^<]*<\/time>/gi, "<time></time>");
export const hashOf = (html: string) =>
  createHash("sha256").update(html).digest("base64url").slice(0, 16);
// A push changes the styles, the built files' names and the pictures folder; no company does.
const BUILT_NAME = new RegExp(
  `((?:${LEAN_ASSET_DIR}/|${LEAN_ASSET_PREFIX})[\\w-]+)\\.\\w{8}(?=\\.)`,
  "g",
);
const PICTURES = new RegExp(`${PICTURES_PREFIX}\\w+/`, "g");
// Starts with "~", as no fingerprint of an older run does: those took in what a push changes.
const markOf = (html: string) =>
  `~${hashOf(
    withoutDay(html)
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/g, "")
      .replace(BUILT_NAME, "$1")
      .replace(PICTURES, PICTURES_PREFIX),
  )}`;
const NO_JOBS = "~";
// Whole days from one "YYYY-MM-DD" to another: a page with no day noted is always old enough.
export const daysFrom = (written: string | undefined, today: string) =>
  written ? Math.round((Date.parse(today) - Date.parse(written)) / DAY) : Infinity;
export const pageKey = (locale: Locale, slug: string) => `${localeSegment(locale)}/${slug}`;
export const pageFile = (key: string) => `${PAGE_PREFIX}/${key}.html`;

// An address with no file is Cloudflare's own "Object not found", so each of these has one.
export const shownPages = (): string[] =>
  ENABLED_LOCALES.flatMap((locale) =>
    [...keptCompanySlugs(locale), ...movedCompanySlugs(locale)].map((slug) =>
      pageKey(locale, slug),
    ),
  );

const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

export function movedPage(locale: Locale, name: string, path: string): string {
  const to = escape(absoluteUrl(path));
  return (
    `<!doctype html><html lang="${locale}"><head><meta charset="utf-8"><title>${escape(name)}</title>` +
    `<link rel="canonical" href="${to}"><meta http-equiv="refresh" content="0; url=${to}"></head>` +
    `<body><p><a href="${to}">${escape(name)}</a></p></body></html>`
  );
}

// Fonts and drawings: a finished page holds its styles and loads the deploy's one script.
export async function pageAssets(publicDir: string, had: readonly string[]) {
  const folder = path.join(publicDir, LEAN_ASSET_DIR);
  const names = (await readdir(folder)).filter(
    (name) => contentType(name) && !/\.(js|css)$/.test(name),
  );
  const known = new Set(had);
  const fresh = await Promise.all(
    names
      .filter((name) => !known.has(name))
      .map(async (name) => [name, await readFile(path.join(folder, name))] as const),
  );
  // Under both names: pages written before the CDN's address was used still ask for the first.
  const upload = (sink: FileSink) =>
    Promise.all(
      fresh.flatMap(([name, bytes]) =>
        [`${ASSET_PREFIX}/${name}`, cdnKeyOf(name)].map((key) =>
          sink.put("public", key, bytes, { type: contentType(name), cache: IMMUTABLE }),
        ),
      ),
    );
  return { names, fresh, upload };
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
    founders = new Map(),
    abouts = new Map(),
    lists = new Set(),
    visa = () => null,
  }: {
    companies: ReadonlyMap<string, CompanyPageData>;
    assets: LeanAssets;
    previous: Uint8Array | null;
    publicDir?: string;
    alerts: boolean;
    now?: number;
    limit?: number;
    shown?: readonly string[];
    founders?: ReadonlyMap<string, number>;
    abouts?: ReadonlyMap<string, CompanyAbout>;
    lists?: ReadonlySet<string>;
    visa?: (slug: string) => { path: string; text: string } | null;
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
  const noJobs = new Set(missing.values());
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
    const html = await renderCompany(locale, { ...company, related }, assets, {
      alerts,
      founders: founders.get(slug),
      about: abouts.get(slug),
      lists,
      visa: visa(slug),
    });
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
  const people = new Set(shown);
  const back: string[] = [];
  const leaving: string[] = [];
  const changed: [key: string, turns: number][] = [];
  // Only the "no jobs" page is one file for many companies: an old fingerprint many share is its.
  const once = new Set<string>();
  const shared = new Set<string>();
  for (const [hash] of Object.values(last.pages)) (once.has(hash) ? shared : once).add(hash);
  const kindOf = (html: string) => (noJobs.has(html) ? NO_JOBS : markOf(html));
  const pages = { ...last.pages };
  let taken = 0;
  for (const key of [...keys, ...dropped, ...closed]) {
    const html = await draw(key);
    if (html === null) continue;
    const before = last.pages[key];
    const kind = kindOf(html);
    // A push alone sends no new look out: raising LOOK does, to the pages that are on.
    const older = current.has(key) && (before?.[2] ?? 0) < LOOK;
    if (!before) fresh.push(key);
    // An older run's fingerprint is of the whole file, and stays until the page's next write.
    else if (!older && (before[0] === kind || before[0] === hashOf(withoutDay(html)))) continue;
    // A company that left gets no new file for a new look: its page still says "no jobs".
    else if (kind === NO_JOBS && shared.has(before[0])) {
      pages[key] = [kind, before[1]];
      taken++;
    } else {
      const slug = key.slice(key.indexOf("/") + 1);
      if (!current.has(key)) leaving.push(key);
      else if (!onBefore.has(slug)) back.push(key);
      else {
        const rest = companies.get(slug)!.jobs >= BUSY_JOBS ? BUSY_REST_DAYS : REST_DAYS;
        const turns = older && people.has(key) ? 1_000 : (day - before[1]) / rest;
        if (turns >= 1) changed.push([key, turns]);
      }
    }
  }
  changed.sort((a, b) => b[1] - a[1]);
  // The limit is for the day: what an earlier run wrote today comes off it.
  const today = Object.values(last.pages).filter(([, written]) => written === day).length;
  const room = Math.max(0, limit - today);
  // Nothing links to a page that left, so these take at most a third of the day's writes.
  const first = leaving.splice(0, Math.ceil(room / 3));
  const sure = [...fresh, ...back, ...first];
  const seen = changed.flatMap(([key]) => (people.has(key) ? [key] : []));
  const unseen = changed.flatMap(([key]) => (people.has(key) ? [] : [key]));
  const share = Math.ceil(Math.max(0, room - sure.length) * SHOWN_SHARE);
  const due = [...sure, ...seen.slice(0, share), ...unseen, ...seen.slice(share), ...leaving];
  const chosen = due.slice(0, room);

  // Files go up before the pages: a deploy drops the names its own build didn't make.
  const files = await pageAssets(publicDir, last.assets);
  const average = 14 * 1024;
  await sink.begin(
    files.fresh.reduce((sum, [, bytes]) => sum + bytes.length, 0) +
      chosen.filter((key) => !last.pages[key]).length * average,
    files.fresh.length * 2 + chosen.length + 2,
  );
  const sent = (await files.upload(sink)).length;

  let bytes = 0;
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
        pages[key] = [kindOf(html), day, LOOK];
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
    assets: [...new Set([...last.assets, ...files.names])],
    pages,
  };
  // Last, so a run that stops half way writes those pages again.
  await sink.put("private", MANIFEST, encodeJson(manifest, 5));
  return {
    companies: companies.size,
    on: on.length,
    pages: keys.length,
    written: chosen.length,
    waiting: due.length - chosen.length,
    gone: dropped.length + closed.length,
    bytes,
    files: sent,
    taken,
  };
}
