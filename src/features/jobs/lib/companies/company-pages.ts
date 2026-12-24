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

export type Place = { name: string; country: string };

// Never its number of jobs: that moves daily, and with it every page that links to it.
export type RelatedCompany = { slug: string; name: string };

type Facts = Pick<CompanyDetail, "levels" | "countries" | "remoteIn" | "newWeek" | "pay">;
export type CompanyPageData = Pick<
  CompanyEntry,
  "slug" | "name" | "jobs" | "remote" | "hybrid" | "startup" | "yc" | "careers"
> & {
  source: JobSourceId | null;
  city: Place | null;
  detail: {
    jobs: ListedJob[];
    families: Tally<RoleFamily>[];
    cities: (Tally<number> & { name: string })[];
  } & Partial<Facts>;
  related?: RelatedCompany[];
  sources?: JobSourceId[];
  built?: string;
  sig?: string;
  rsig?: string;
};

// 8 reads at once keep the pooled database well inside its connection limit.
const AT_ONCE = 8;
const GROUP = 250;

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
      ...detail,
      cities: detail.cities.flatMap((tally) => {
        const name = cityById(tally.key)?.name;
        return name ? [{ ...tally, name }] : [];
      }),
    },
    sources: [...entry.sources],
    built: dayOf(now),
  };
}

const RELATED = { city: 4, country: 6, total: 8 } as const;

// By name, never by number of jobs, so a list changes only when a company comes or goes.
export function relatedCompanies(
  entries: readonly CompanyEntry[],
  countryOf: (city: number) => string | null = () => null,
): Map<string, RelatedCompany[]> {
  const sorted = [...entries].sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
  const groups = (limit: number, key: (entry: CompanyEntry) => string | null) => {
    const byKey = new Map<string, CompanyEntry[]>();
    const at = new Map<string, { group: CompanyEntry[]; index: number }>();
    for (const entry of sorted) {
      const found = key(entry);
      if (found === null) continue;
      const group = byKey.get(found) ?? [];
      byKey.set(found, group);
      at.set(entry.slug, { group, index: group.push(entry) - 1 });
    }
    return { limit, at };
  };
  const field = ({ startup, family = 0 }: CompanyEntry) => `${startup} ${family}`;
  const inCountry = (entry: CompanyEntry) => {
    const country = countryOf(entry.city);
    return country && `${field(entry)} ${country}`;
  };
  const order = [
    groups(RELATED.city, (entry) => (entry.city > 0 ? `${field(entry)} ${entry.city}` : null)),
    groups(RELATED.country, inCountry),
    groups(RELATED.total, field),
    groups(RELATED.total, (entry) => (entry.city > 0 ? String(entry.city) : null)),
    groups(RELATED.total, () => ""),
  ];
  return new Map(
    sorted.map((entry) => {
      const picked = new Map<string, RelatedCompany>();
      for (const { limit, at } of order) {
        const { group, index } = at.get(entry.slug) ?? { group: [], index: 0 };
        for (let step = 1; step < group.length && picked.size < limit; step++) {
          const { slug, name } = group[(index + step) % group.length]!;
          picked.set(slug, { slug, name });
        }
      }
      return [entry.slug, [...picked.values()]];
    }),
  );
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
  kept: number;
  waiting: number;
  // A company whose read failed keeps yesterday's page, so it never turns into a 404.
  failed: string[];
  error: string | null;
  deleted: number;
  shards: number;
};

// Raise it when a page's shape or sources change: the next build then writes every page again.
const PAGE_SHAPE = 2;
// The CDN keeps a page 3 days, so reading a changed company sooner mostly costs egress.
export const COMPANY_PAGE_REFRESH_DAYS = 3;

const shortHash = (value: unknown) =>
  createHash("md5").update(JSON.stringify(value)).digest("base64url").slice(0, 12);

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
    worth?: (company: CompanyEntry) => boolean;
  } = {},
): Promise<CompanyPagesBuild> {
  const { cityById } = await import("@/features/jobs/lib/geo/cities");
  const builtAt = new Date(now);
  const stored = await loadShards(db, { cacheDir });
  const before = (slug: string) => {
    const shard = stored.get(shardOf(slug));
    const page = shard?.pages[slug];
    return page ? { page, sigs: shard.sigs[slug] ?? null } : null;
  };
  const entries = (await companyEntries(db, now, { fingerprints: true })).filter(
    (entry) => before(entry.slug) !== null || worth(entry),
  );
  const related = relatedCompanies(entries, (city) => cityById(city)?.country ?? null);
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
      const page = old.sigs[1] !== rsig ? { ...old.page, related: links } : old.page;
      pages.set(entry.slug, { page, sig, rsig });
      continue;
    }
    const whole = old?.page.detail.newWeek !== undefined;
    if (!full && whole && old.sigs && Date.parse(old.page.built ?? "") > refreshBefore) {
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
      const old = before(entry.slug);
      if (old)
        pages.set(entry.slug, {
          page: old.page,
          sig: old.sigs?.[0] ?? "",
          rsig: old.sigs?.[1] ?? "",
        });
      // A failed query's message is its SQL and params; the database's own reason is its cause.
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

export const readCompanyPage = (db: Db, slug: string): Promise<CompanyPageData | null> =>
  readShardPage(db, slug);
