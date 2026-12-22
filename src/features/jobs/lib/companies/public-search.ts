import { sql, type SQL } from "drizzle-orm";
import type { Db } from "@/db/client";
import { packedJobs } from "@/db/schema";
import { absoluteUrl } from "@/lib/seo/urls";
import { FLAG, listingIdOf } from "../store/codes";
import { searchDocs } from "../store/packs";
import { SHOWN_FOR_MS, listingRows, queryWords, type CandidateRow } from "../read/records";
import { linkRequired } from "../match/paywall";
import { sourceCredit } from "../read/sources";
import type { EmploymentType, Seniority } from "../types";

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
  seniority: Seniority | null;
  postedAt: string;
  skills: string[];
  // The job's page on the board, where Pro opens the posting; the posting itself where its source's terms need that.
  applyUrl: string;
  sourceCredit: string;
  ottoUrl: string;
};

export type PublicJobFilters = { q: string; remote?: boolean };
export type PublicJobPage = { limit: number; offset: number };

// Himalayas' terms bar passing its jobs to other search engines.
export const HIDDEN_SOURCE = "himalayas";

const boardJobUrl = (id: string) =>
  absoluteUrl(`/?${new URLSearchParams({ job: id, utm_source: "mcp", utm_medium: "connector" })}`);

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
    applyUrl: linkRequired(row.source) ? row.url : boardJobUrl(row.id),
    sourceCredit: sourceCredit(row.source),
    ottoUrl: ottoJobUrl(row.id),
  };
}

// listings_words_idx covers just these rows; the planner uses it only for this literal.
export const OPENINGS = sql`(${packedJobs.flags} & ${sql.raw(String(FLAG.evergreen | FLAG.copy))}) = 0`;

export const remoteOnly = (): SQL =>
  sql`(${packedJobs.flags} & ${FLAG.remote | FLAG.openingRemote}) <> 0`;

const clamp = (value: number, max: number, min: number) =>
  Math.min(max, Math.max(min, Math.floor(Number.isFinite(value) ? value : min)));

export async function searchPublicJobs(
  db: Db,
  filters: PublicJobFilters,
  page: PublicJobPage,
): Promise<{ jobs: PublicJob[]; total: number }> {
  const bounded = {
    limit: clamp(page.limit, PUBLIC_SEARCH_LIMITS.limit, 1),
    offset: clamp(page.offset, PUBLIC_SEARCH_LIMITS.offset, 0),
  };
  // From the search postings (packs.ts buildWords), built with the day's rebuild from the jobs fresh then: no scan
  // of the jobs.
  const { ids, total } = await searchDocs(
    db,
    queryWords(filters.q),
    filters.remote === true,
    bounded,
  );
  const byId = new Map((await listingRows(db, ids)).map((row) => [row.listing, row]));
  return {
    jobs: ids.flatMap((id) => {
      const row = byId.get(id);
      return row ? [publicJob(row)] : [];
    }),
    total,
  };
}

// One open job by its public id, read from its own card; null for anything a search wouldn't show.
export async function publicRow(db: Db, id: string, now: number): Promise<CandidateRow | null> {
  const listing = listingIdOf(id.trim());
  if (listing === null) return null;
  const [row] = await listingRows(db, [listing]);
  if (!row || row.source === HIDDEN_SOURCE) return null;
  if ((row.flags & (FLAG.evergreen | FLAG.copy)) !== 0) return null;
  if (Math.min(row.postedAt, row.firstSeenAt) < now - SHOWN_FOR_MS) return null;
  return row;
}

export async function publicJobById(db: Db, id: string, now: number): Promise<PublicJob | null> {
  const row = await publicRow(db, id, now);
  return row && publicJob(row);
}
