import { and, sql, type SQL } from "drizzle-orm";
import type { Db } from "@/db/client";
import { jobBoards, listings } from "@/db/schema";
import { absoluteUrl } from "@/lib/seo/urls";
import { FLAG, listingIdOf } from "./codes";
import {
  FRESH_FOR_MS,
  listingRows,
  queryWords,
  rowsOf,
  shownConditions,
  type CandidateRow,
} from "./records";
import { sourceCredit } from "./sources";
import type { EmploymentType, Seniority } from "./types";

// Shallow on purpose: a public search shows a few openings, not the whole pool the app ranks.
export const PUBLIC_SEARCH_LIMITS = { limit: 10, offset: 100, timeout: "8s" } as const;

// What anyone may see of a job: never its post text, which the feeds allow only inside the app.
export type PublicJob = {
  id: string;
  title: string;
  company: string;
  location: string;
  remote: boolean;
  employmentType: EmploymentType | null;
  seniority: Seniority;
  postedAt: string;
  skills: string[];
  applyUrl: string;
  sourceCredit: string;
  ottoUrl: string;
};

export type PublicJobFilters = { q: string; remote?: boolean };
export type PublicJobPage = { limit: number; offset: number };

// Himalayas' terms bar passing its jobs to other search engines.
export const HIDDEN_SOURCE = "himalayas";

export function ottoJobUrl(id: string): string {
  const query = new URLSearchParams({
    next: `/dashboard/jobs?tailor=${id}`,
    utm_source: "mcp",
    utm_medium: "connector",
    utm_campaign: "otto_jobs",
  });
  return absoluteUrl(`/login?${query}`);
}

function publicJob(row: CandidateRow): PublicJob {
  return {
    id: row.id,
    title: row.title,
    company: row.company,
    location: row.location,
    remote: row.remote,
    employmentType: row.employmentType,
    seniority: row.seniority,
    postedAt: new Date(row.postedAt).toISOString(),
    skills: row.keywords,
    applyUrl: row.url,
    sourceCredit: sourceCredit(row.source),
    ottoUrl: ottoJobUrl(row.id),
  };
}

// listings_words_idx covers just these rows; the planner uses it only for this literal.
export const OPENINGS = sql`(${listings.flags} & ${sql.raw(String(FLAG.evergreen | FLAG.copy))}) = 0`;

// Each job's search words as the GIN index listings_words_idx holds them; it must stay the same expression as
// 20261216120000_listings_words_index.sql, or the planner reads every job instead.
export const SEARCH_WORDS = sql`array_to_tsvector(array_remove(string_to_array(${listings.search}, ' '), ''))`;

// Every query word starts one of the job's words ('word':*), as `like '% word%'` on the stored text did. Words hold
// only letters and digits (queryWords), so none needs escaping inside its quotes.
export const wordsQuery = (words: readonly string[]): string =>
  words.map((word) => `'${word}':*`).join(" & ");

// One condition for all the query words, matched against each job's stored search words; none without words.
export const wordConditions = (words: readonly string[]): SQL[] =>
  words.length === 0 ? [] : [sql`${SEARCH_WORDS} @@ ${wordsQuery(words)}::tsquery`];

export const remoteOnly = (): SQL =>
  sql`(${listings.flags} & ${FLAG.remote | FLAG.openingRemote}) <> 0`;

const clamp = (value: number, max: number, min: number) =>
  Math.min(max, Math.max(min, Math.floor(Number.isFinite(value) ? value : min)));

// One page of the newest open openings matching every word, with the total; copies and Himalayas jobs never show.
export function openingsQuery(filters: PublicJobFilters, page: PublicJobPage, now: number): SQL {
  const conditions = [
    OPENINGS,
    shownConditions(now),
    sql`${jobBoards.source} <> ${HIDDEN_SOURCE}`,
    ...wordConditions(queryWords(filters.q)),
  ];
  if (filters.remote) conditions.push(remoteOnly());
  return sql`
    select ${listings.id} as id, (count(*) over ())::int as total
    from ${listings}
    join ${jobBoards} on ${jobBoards.id} = ${listings.board}
    where ${and(...conditions)}
    order by least(${listings.posted}, ${listings.seen}) desc, ${listings.id}
    limit ${page.limit}::int offset ${page.offset}::int
  `;
}

export async function searchPublicJobs(
  db: Db,
  filters: PublicJobFilters,
  page: PublicJobPage,
  now: number,
): Promise<{ jobs: PublicJob[]; total: number }> {
  const bounded = {
    limit: clamp(page.limit, PUBLIC_SEARCH_LIMITS.limit, 1),
    offset: clamp(page.offset, PUBLIC_SEARCH_LIMITS.offset, 0),
  };
  return db.transaction(async (tx) => {
    await tx.execute(
      sql`set local statement_timeout = ${sql.raw(`'${PUBLIC_SEARCH_LIMITS.timeout}'`)}`,
    );
    const found = rowsOf<{ id: number | string; total: number }>(
      await tx.execute(openingsQuery(filters, bounded, now)),
    );
    const ids = found.map((row) => Number(row.id));
    const byId = new Map((await listingRows(tx, ids)).map((row) => [row.listing, row]));
    const jobs = ids.flatMap((id) => {
      const row = byId.get(id);
      return row ? [publicJob(row)] : [];
    });
    return { jobs, total: found[0]?.total ?? 0 };
  });
}

// One open job by its public id; null for anything a search wouldn't show.
export async function publicJobById(db: Db, id: string, now: number): Promise<PublicJob | null> {
  const listing = listingIdOf(id.trim());
  if (listing === null) return null;
  const [row] = await listingRows(db, [listing]);
  if (!row || row.source === HIDDEN_SOURCE) return null;
  if ((row.flags & (FLAG.evergreen | FLAG.copy)) !== 0) return null;
  if (Math.min(row.postedAt, row.firstSeenAt) < now - FRESH_FOR_MS) return null;
  return publicJob(row);
}
