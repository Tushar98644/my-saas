import { sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { publicCompanyPages } from "@/db/schema";
import type { HiringSystemId } from "@/lib/ats/types";
import { isAtsId } from "@/lib/seo-pages/ats";
import { rowsOf } from "./records";
import { BOARD_SOURCES, type BoardSource } from "./types";

// The A to Z company directory (/companies/a-z/<letter>) and the hiring-system lists (/companies/ats/<system>):
// links to every company page, so crawlers find them by links and not only the sitemap. Both read the light
// columns of public_company_pages (slug, name, jobs), never a page's jsonb, in one query per page.

export const DIGITS = "0-9";
export const LETTERS: readonly string[] = [..."abcdefghijklmnopqrstuvwxyz", DIGITS];

export const isLetter = (value: string): boolean => LETTERS.includes(value);

// A slug's page in the directory: its first letter, or 0-9 (slugs are [a-z0-9-] and never start with "-").
export const letterOf = (slug: string): string => (/^[a-z]/.test(slug) ? slug[0]! : DIGITS);

// The letters with at least one of these companies, in directory order.
export function lettersOf(slugs: Iterable<string>): string[] {
  const found = new Set<string>();
  for (const slug of slugs) found.add(letterOf(slug));
  return LETTERS.filter((letter) => found.has(letter));
}

// The hiring systems the job read knows companies by (a board, not a remote job feed) that have a guide page.
export type ListedSystem = BoardSource & HiringSystemId;
const LISTED_SYSTEMS = BOARD_SOURCES.filter((source): source is ListedSystem =>
  isAtsId(source),
);
export const isListedSystem = (value: string): value is ListedSystem =>
  (LISTED_SYSTEMS as readonly string[]).includes(value);

export type DirectoryCompany = { slug: string; name: string; jobs: number };

// A row built before the columns existed (20261215120000) has its name and count in data only, until the next run.
const NAME = sql`coalesce(${publicCompanyPages.name}, ${publicCompanyPages.data}->>'name')`;
const JOBS = sql`coalesce(${publicCompanyPages.jobs}, (${publicCompanyPages.data}->>'jobs')::int)`;

// Every company with an open job whose slug starts with the letter, A to Z. Only companies with an open job have
// a row, and the count is checked too, so the directory never links a noindex page.
export async function readLetter(db: Db, letter: string): Promise<DirectoryCompany[]> {
  if (!isLetter(letter)) return [];
  const starts =
    letter === DIGITS
      ? sql`${publicCompanyPages.slug} ~ '^[0-9]'`
      : sql`left(${publicCompanyPages.slug}, 1) = ${letter}`;
  const rows = rowsOf<DirectoryCompany>(
    await db.execute(sql`
      select ${publicCompanyPages.slug} as slug, ${NAME} as name, ${JOBS} as jobs
      from ${publicCompanyPages}
      where ${starts} and ${JOBS} > 0
      order by ${publicCompanyPages.slug} collate "C"
    `),
  );
  return rows.map((row) => ({ slug: row.slug, name: row.name, jobs: Number(row.jobs) }));
}

export type SystemCompanies = { companies: DirectoryCompany[]; total: number };

// The companies that hire through a system, the most open jobs first, and how many there are in all.
export async function readSystemCompanies(
  db: Db,
  system: ListedSystem,
  limit: number,
): Promise<SystemCompanies> {
  const rows = rowsOf<DirectoryCompany & { total: number }>(
    await db.execute(sql`
      select ${publicCompanyPages.slug} as slug, ${NAME} as name, ${JOBS} as jobs,
        (count(*) over ())::int as total
      from ${publicCompanyPages}
      where ${publicCompanyPages.source} = ${system} and ${JOBS} > 0
      order by ${JOBS} desc, ${publicCompanyPages.slug} collate "C"
      limit ${limit}
    `),
  );
  return {
    companies: rows.map((row) => ({ slug: row.slug, name: row.name, jobs: Number(row.jobs) })),
    total: Number(rows[0]?.total ?? 0),
  };
}
