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
};

// 8 reads at once keep the pooled database well inside its connection limit.
const AT_ONCE = 8;
// 500 rows in one insert (about 5 MB of JSON) ran past the database's statement timeout on 2026-12-12, on the
// free plan's smallest machine. 100 rows a statement, each in its own transaction with a 2-minute limit, as
// the match index does.
const BATCH = 100;

export function companyPageData(
  entry: CompanyEntry,
  detail: CompanyDetail,
  cityById: (id: number) => City | null,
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
  };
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
const excluded = (column: "data" | "built_at") => sql.raw(`excluded.${column}`);

export async function buildCompanyPages(db: Db, now: number): Promise<CompanyPagesBuild> {
  // Loaded here, not at the top, so a page that only reads a row never loads the 1.6 MB city list.
  const { cityById } = await import("@/lib/geo/cities");
  const entries = await companyEntries(db, now);
  const builtAt = new Date(now);
  const rows: { slug: string; data: CompanyPageData; builtAt: Date }[] = [];
  const failed: string[] = [];
  let error: string | null = null;
  await eachAtOnce(entries, AT_ONCE, async (entry) => {
    try {
      const detail = await companyDetail(db, entry, now);
      rows.push({ slug: entry.slug, data: companyPageData(entry, detail, cityById), builtAt });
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
          set: { data: excluded("data"), builtAt: excluded("built_at") },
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
    .select({ data: publicCompanyPages.data })
    .from(publicCompanyPages)
    .where(eq(publicCompanyPages.slug, slug))
    .limit(1);
  return row?.data ?? null;
}
