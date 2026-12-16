import { and, eq, lt, lte, notInArray, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { publicCompanyPages } from "@/db/schema";
import type { City } from "@/lib/geo/cities";
import {
  companyDetail,
  companyEntries,
  type CompanyDetail,
  type CompanyEntry,
  type ListedJob,
  type Tally,
} from "./public-pages";
import type { JobSourceId, RoleFamily } from "./types";

// Each company page is one row, built once a day on GitHub's runner. A page used to read the whole
// companies list (about 1.5 MB) twice per render, and crawlers render thousands a day on 8 CPU-minutes.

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
  // The day the row was built ("2026-12-16"), for the page's "Updated" line. readCompanyPage takes it from
  // built_at, so a row from before 2026-12-16 has it too.
  built?: string;
};

// 8 reads at once keep the pooled database well inside its connection limit.
const AT_ONCE = 8;
// 500 rows in one insert (about 5 MB of JSON) ran past the database's statement timeout on 2026-12-12, on the
// free plan's smallest machine. 100 rows a statement, each in its own transaction with a 2-minute limit, as
// the match index does.
const BATCH = 100;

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
  // A company whose read failed keeps yesterday's row, so its page never turns into a 404 for a day.
  failed: string[];
  // Why the first of them failed, for the run's log.
  error: string | null;
  deleted: number;
};

// The value an upsert would have written, for the row it updates instead.
const excluded = (column: "data" | "built_at" | "name" | "source" | "jobs") =>
  sql.raw(`excluded.${column}`);

export async function buildCompanyPages(db: Db, now: number): Promise<CompanyPagesBuild> {
  // Loaded here, not at the top, so a page that only reads a row never loads the 1.6 MB city list.
  const { cityById } = await import("@/lib/geo/cities");
  const entries = await companyEntries(db, now);
  const builtAt = new Date(now);
  const related = relatedCompanies(entries);
  const rows: (typeof publicCompanyPages.$inferInsert)[] = [];
  const failed: string[] = [];
  let error: string | null = null;
  await eachAtOnce(entries, AT_ONCE, async (entry) => {
    try {
      const detail = await companyDetail(db, entry, now);
      const data = companyPageData(entry, detail, cityById, now);
      data.related = related.get(entry.slug) ?? [];
      rows.push({
        slug: entry.slug,
        data,
        builtAt,
        name: data.name,
        source: data.source,
        jobs: data.jobs,
      });
    } catch (reason) {
      failed.push(entry.slug);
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
  });
  // Slug order, so two runs at once (a manual one beside the daily step) lock rows in the same order and never deadlock.
  rows.sort((a, b) => (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0));
  for (let start = 0; start < rows.length; start += BATCH) {
    await db.transaction(async (tx) => {
      await tx.execute(sql`set local statement_timeout = '120s'`);
      await tx
        .insert(publicCompanyPages)
        .values(rows.slice(start, start + BATCH))
        .onConflictDoUpdate({
          target: publicCompanyPages.slug,
          set: {
            data: excluded("data"),
            builtAt: excluded("built_at"),
            name: excluded("name"),
            source: excluded("source"),
            jobs: excluded("jobs"),
          },
          // A slower run that started earlier (a manual one beside the daily step) never replaces a newer row.
          setWhere: lte(publicCompanyPages.builtAt, excluded("built_at")),
        });
    });
  }
  // A company with no open job today loses its row; a later run's rows are never older than this one's.
  const gone = await db
    .delete(publicCompanyPages)
    .where(
      and(
        lt(publicCompanyPages.builtAt, builtAt),
        failed.length > 0 ? notInArray(publicCompanyPages.slug, failed) : undefined,
      ),
    )
    .returning({ slug: publicCompanyPages.slug });
  return { companies: entries.length, written: rows.length, failed, error, deleted: gone.length };
}

// One row by its primary key; null when no company has that slug.
export async function readCompanyPage(db: Db, slug: string): Promise<CompanyPageData | null> {
  const [row] = await db
    .select({ data: publicCompanyPages.data, builtAt: publicCompanyPages.builtAt })
    .from(publicCompanyPages)
    .where(eq(publicCompanyPages.slug, slug))
    .limit(1);
  return row ? { ...row.data, built: dayOf(row.builtAt.getTime()) } : null;
}
