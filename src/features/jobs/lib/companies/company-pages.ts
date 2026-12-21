import { createHash } from "node:crypto";
import type { Db } from "@/db/client";
import type { City } from "@/features/jobs/lib/geo/cities";
import { worthAPage } from "@/content/kept";
import { SHARDS, shardOf } from "./company-page-files";
import {
  loadShards,
  readShardPage,
  writeShards,
  type ShardPages,
  type ShardSigs,
} from "./company-page-shards";
import { noteRead } from "../store/egress";
import {
  companyDetail,
  companyDetails,
  companyEntries,
  type CompanyDetail,
  type CompanyEntry,
  type ListedJob,
  type Tally,
} from "./public-pages";
import type { JobSourceId, RoleFamily } from "../types";

// Every company page is built once a day on GitHub's runner and kept in 256 shards (company-page-shards.ts), which
// each deploy copies into its own files (company-page-files.ts), so a page view reads no database. A page used to
// read the whole companies list (about 1.5 MB) twice per render, then one row of public_company_pages per view.

export type Place = { name: string; country: string };

// Another company page this one links to, so crawlers and readers find every page by links, not only the sitemap.
export type RelatedCompany = { slug: string; name: string; jobs: number };

// Only what the company page shows, with its cities already named, so the page never loads cities.json.
export type CompanyPageData = Pick<
  CompanyEntry,
  "slug" | "name" | "jobs" | "remote" | "hybrid" | "startup" | "yc" | "careers"
> & {
  // Its first hiring system, which the page explains and links to its guide.
  source: JobSourceId | null;
  city: Place | null;
  detail: {
    jobs: ListedJob[];
    families: Tally<RoleFamily>[];
    // The most jobs first; a city the list can't name is left out, as the page always did.
    cities: (Tally<number> & { name: string })[];
  };
  // Up to 8 other companies (relatedCompanies). Missing on a row from before 2026-12-15 and on a page read live.
  related?: RelatedCompany[];
  // The month the row was built ("2026-12"), for the title. Missing on a row from before 2026-12-15.
  month?: string;
  // Every system its jobs come from, its first first: the page names its careers page alone only when none is a
  // public job board. Missing on a row from before 2026-12-16.
  sources?: JobSourceId[];
  // The day the page was built ("2026-12-16"), for the page's "Updated" line.
  built?: string;
  // Only on a row of public_company_pages (before 2026-12-18): what it was built from. The shards keep these apart.
  sig?: string;
  rsig?: string;
};

// 8 reads at once keep the pooled database well inside its connection limit.
const AT_ONCE = 8;
// Companies read together, those on the same boards next to each other (companyDetails).
const GROUP = 250;

const monthOf = (now: number): string => new Date(now).toISOString().slice(0, 7);
const dayOf = (now: number): string => new Date(now).toISOString().slice(0, 10);

export function companyPageData(
  entry: CompanyEntry,
  detail: CompanyDetail,
  cityById: (id: number) => City | null,
  now: number,
): CompanyPageData {
  const city = cityById(entry.city);
  return {
    slug: entry.slug,
    name: entry.name,
    jobs: entry.jobs,
    remote: entry.remote,
    hybrid: entry.hybrid,
    startup: entry.startup,
    yc: entry.yc,
    careers: entry.careers,
    source: entry.sources[0] ?? null,
    city: city ? { name: city.name, country: city.country } : null,
    detail: {
      jobs: detail.jobs,
      families: detail.families,
      cities: detail.cities.flatMap((tally) => {
        const name = cityById(tally.key)?.name;
        return name ? [{ ...tally, name }] : [];
      }),
    },
    month: monthOf(now),
    sources: [...entry.sources],
    built: dayOf(now),
  };
}

// How many related companies a page links, and how many of each kind first.
const RELATED = { city: 3, system: 3, total: 8 } as const;

// Each company's related companies: the next few in its city and on its hiring system (each list the most jobs
// first, wrapping round), then its alphabetical neighbours, then more on its system. "The next few" rather than
// "the biggest" spreads the links: every company is linked from the pages just before it in each list, so no page
// depends on the sitemap alone. Only companies with an open job are entries, so no link goes to a noindex page.
export function relatedCompanies(entries: readonly CompanyEntry[]): Map<string, RelatedCompany[]> {
  const groups = (key: (entry: CompanyEntry) => string | null) => {
    const byKey = new Map<string, CompanyEntry[]>();
    for (const entry of entries) {
      const found = key(entry);
      if (found === null) continue;
      const group = byKey.get(found);
      if (group) group.push(entry);
      else byKey.set(found, [entry]);
    }
    const at = new Map<string, { group: CompanyEntry[]; index: number }>();
    for (const group of byKey.values())
      group.forEach((entry, index) => at.set(entry.slug, { group, index }));
    return at;
  };
  const byCity = groups((entry) => (entry.city > 0 ? String(entry.city) : null));
  const bySystem = groups((entry) => entry.sources[0] ?? null);
  const alphabetical = [...entries].sort((a, b) =>
    a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0,
  );
  const related = new Map<string, RelatedCompany[]>();
  alphabetical.forEach((entry, position) => {
    const picked = new Map<string, RelatedCompany>();
    const add = (other: CompanyEntry | undefined) => {
      if (!other || other.slug === entry.slug || picked.has(other.slug)) return false;
      if (picked.size >= RELATED.total) return false;
      picked.set(other.slug, { slug: other.slug, name: other.name, jobs: other.jobs });
      return true;
    };
    const next = (found: { group: CompanyEntry[]; index: number } | undefined, count: number) => {
      if (!found) return;
      let added = 0;
      for (let step = 1; step < found.group.length && added < count; step++)
        if (add(found.group[(found.index + step) % found.group.length])) added++;
    };
    next(byCity.get(entry.slug), RELATED.city);
    next(bySystem.get(entry.slug), RELATED.system);
    add(alphabetical[position - 1]);
    add(alphabetical[position + 1]);
    next(bySystem.get(entry.slug), RELATED.total);
    next(byCity.get(entry.slug), RELATED.total);
    related.set(entry.slug, [...picked.values()]);
  });
  return related;
}

async function eachAtOnce<T>(
  items: readonly T[],
  limit: number,
  run: (item: T) => Promise<void>,
): Promise<void> {
  let next = 0;
  const worker = async () => {
    while (next < items.length) await run(items[next++]!);
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
}

export type CompanyPagesBuild = {
  companies: number;
  written: number;
  // Pages kept as they were: nothing on the page changed, or only the related list or month (patched in place).
  kept: number;
  // A company whose jobs changed but whose page is newer than COMPANY_PAGE_REFRESH_DAYS: read on a later day.
  waiting: number;
  // A company whose read failed keeps yesterday's page, so it never turns into a 404.
  failed: string[];
  // Why the first of them failed, for the run's log.
  error: string | null;
  deleted: number;
  // Shards whose bytes changed and were written.
  shards: number;
};

// Raised when the stored page's shape or what it is built from changes, so the next build writes every page again.
const PAGE_SHAPE = 1;
// A company whose jobs changed is read again once its page is this many days old. The page itself is kept 3 days on
// the CDN (companies/[slug]/route.ts), so a fresher page is rarely seen sooner, and reading every changed company
// daily was most of the build's egress (at 600K jobs, about 2.5 KB a company). A new company is read at once.
export const COMPANY_PAGE_REFRESH_DAYS = 3;

const shortHash = (value: unknown) =>
  createHash("md5").update(JSON.stringify(value)).digest("base64url").slice(0, 12);

// Everything the page shows that comes from the company's jobs and boards: unchanged, its page needs no new read.
const signatureOf = (entry: CompanyEntry) =>
  shortHash([
    PAGE_SHAPE,
    entry.slug,
    entry.name,
    entry.jobs,
    entry.remote,
    entry.hybrid,
    entry.city,
    entry.startup,
    entry.yc,
    entry.careers,
    entry.sources,
    [...entry.boards].sort((a, b) => a - b),
    [...entry.names].sort(),
    [...(entry.fps ?? [])].sort(),
  ]);

// Builds every company's page into the shards. Most days it reads again only the companies that changed and keeps
// the rest from the stored shards: read from cacheDir when the copy there is current (the daily workflow keeps
// one), else from the database (~5 to 10 MB). Writes only the shards whose bytes changed.
export async function buildCompanyPages(
  db: Db,
  now: number,
  {
    full = false,
    cacheDir = null,
    deadline = Number.POSITIVE_INFINITY,
    worth = worthAPage,
  }: {
    full?: boolean;
    cacheDir?: string | null;
    deadline?: number;
    // Which new companies get a page (kept.ts); one that has a page is built while it has a job.
    worth?: (company: CompanyEntry) => boolean;
  } = {},
): Promise<CompanyPagesBuild> {
  // Loaded here, not at the top, so a page that only reads a row never loads the 1.6 MB city list.
  const { cityById } = await import("@/features/jobs/lib/geo/cities");
  const builtAt = new Date(now);
  const month = monthOf(now);
  const stored = await loadShards(db, { cacheDir });
  const before = (slug: string) => {
    const shard = stored.get(shardOf(slug));
    const page = shard?.pages[slug];
    return page ? { page, sigs: shard.sigs[slug] ?? null } : null;
  };
  const entries = (await companyEntries(db, now, { fingerprints: true })).filter(
    (entry) => before(entry.slug) !== null || worth(entry),
  );
  const related = relatedCompanies(entries);
  const refreshBefore = now - COMPANY_PAGE_REFRESH_DAYS * 24 * 60 * 60 * 1_000;
  const pages = new Map<string, { page: CompanyPageData; sig: string; rsig: string }>();
  const failed: string[] = [];
  let error: string | null = null;
  let waiting = 0;
  let written = 0;
  const toRead: { entry: CompanyEntry; sig: string; rsig: string }[] = [];
  for (const entry of entries) {
    const sig = signatureOf(entry);
    const links = related.get(entry.slug) ?? [];
    const rsig = shortHash(links);
    const old = before(entry.slug);
    if (!full && old && old.sigs?.[0] === sig) {
      // Unchanged: only its related list and the month are brought up to date, without a read.
      const page =
        old.sigs[1] !== rsig || old.page.month !== month
          ? { ...old.page, related: links, month }
          : old.page;
      pages.set(entry.slug, { page, sig, rsig });
      continue;
    }
    if (!full && old?.sigs && Date.parse(old.page.built ?? "") > refreshBefore) {
      waiting += 1;
      pages.set(entry.slug, { page: old.page, sig: old.sigs[0], rsig: old.sigs[1] });
      continue;
    }
    toRead.push({ entry, sig, rsig });
  }
  const write = async (
    { entry, sig, rsig }: (typeof toRead)[number],
    read: () => Promise<CompanyDetail>,
  ) => {
    try {
      const detail = await read();
      noteRead(detail.jobs);
      noteRead(detail.families);
      noteRead(detail.cities);
      const page = companyPageData(entry, detail, cityById, now);
      page.related = related.get(entry.slug) ?? [];
      pages.set(entry.slug, { page, sig, rsig });
      written += 1;
    } catch (reason) {
      failed.push(entry.slug);
      // Yesterday's page, as it was.
      const old = before(entry.slug);
      if (old)
        pages.set(entry.slug, {
          page: old.page,
          sig: old.sigs?.[0] ?? "",
          rsig: old.sigs?.[1] ?? "",
        });
      // A failed query's message is its SQL and every param, and the database's own reason is its cause: keep that,
      // on one line, so the run's warning shows it whole.
      error ??= (
        reason instanceof Error
          ? reason.cause instanceof Error
            ? reason.cause.message
            : (reason.message.split("\nparams:")[0] ?? "")
          : String(reason)
      )
        .replace(/\s+/g, " ")
        .slice(0, 300);
    }
  };
  // Biggest companies' boards first, and one board's companies together.
  const place = new Map<number, number>();
  for (const { entry } of toRead)
    for (const board of entry.boards) if (!place.has(board)) place.set(board, place.size);
  const order = toRead
    .map((item) => ({ item, at: Math.min(...item.entry.boards.map((board) => place.get(board)!)) }))
    .sort((a, b) => a.at - b.at)
    .map(({ item }) => item);
  const groups = Array.from({ length: Math.ceil(order.length / GROUP) }, (_, i) =>
    order.slice(i * GROUP, (i + 1) * GROUP),
  );
  await eachAtOnce(groups, AT_ONCE, async (group) => {
    if (Date.now() >= deadline) {
      // Out of time: yesterday's pages stay, and these are read by the next run.
      for (const { entry } of group) {
        waiting += 1;
        const old = before(entry.slug);
        if (old)
          pages.set(entry.slug, {
            page: old.page,
            sig: old.sigs?.[0] ?? "",
            rsig: old.sigs?.[1] ?? "",
          });
      }
      return;
    }
    const details = await companyDetails(
      db,
      group.map(({ entry }) => entry),
      now,
    ).catch(() => null);
    // A group that can't be read is read one by one, so one company's trouble stays its own.
    for (const [i, item] of group.entries())
      await write(item, async () => details?.[i] ?? companyDetail(db, item.entry, now));
  });
  const shards = Array.from({ length: SHARDS }, (_, shard) => ({
    shard,
    pages: {} as ShardPages,
    sigs: {} as ShardSigs,
  }));
  for (const [slug, { page, sig, rsig }] of pages) {
    const shard = shards[shardOf(slug)]!;
    shard.pages[slug] = page;
    shard.sigs[slug] = [sig, rsig];
  }
  // A company with no open job today loses its page.
  let deleted = 0;
  for (const shard of stored.values())
    for (const slug of Object.keys(shard.pages)) if (!pages.has(slug)) deleted += 1;
  const changed = await writeShards(db, shards, stored, builtAt, { cacheDir });
  return {
    companies: entries.length,
    written,
    kept: entries.length - written - failed.length - waiting,
    waiting,
    failed,
    error,
    deleted,
    shards: changed,
  };
}

// One company's page from the database's shards (the company alert emails and scripts; the site reads its own
// files); null when no company has that slug.
export const readCompanyPage = (db: Db, slug: string): Promise<CompanyPageData | null> =>
  readShardPage(db, slug);
