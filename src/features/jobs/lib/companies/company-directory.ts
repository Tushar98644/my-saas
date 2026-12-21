import type { HiringSystemId } from "@/features/jobs/lib/ats/types";
import { isAtsId } from "@/content/ats";
import type { DirectoryRow } from "./company-page-files";
import { BOARD_SOURCES, type BoardSource } from "../types";

// The A to Z company directory (/companies/a-z/<letter>) and the hiring-system lists (/companies/ats/<system>):
// links to every company page, so crawlers find them by links and not only the sitemap. Both filter the deployment's
// directory file (company-page-files.ts): every company with an open job by slug, with its name, jobs and system.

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
const LISTED_SYSTEMS = BOARD_SOURCES.filter((source): source is ListedSystem => isAtsId(source));
export const isListedSystem = (value: string): value is ListedSystem =>
  (LISTED_SYSTEMS as readonly string[]).includes(value);

export type DirectoryCompany = { slug: string; name: string; jobs: number };

const toCompany = (row: DirectoryRow): DirectoryCompany => ({
  slug: row.slug,
  name: row.name,
  jobs: row.jobs,
});

// Every company with an open job whose slug starts with the letter, A to Z (the rows are in slug order). The count
// is checked too, so the directory never links a noindex page.
export function readLetter(rows: readonly DirectoryRow[], letter: string): DirectoryCompany[] {
  if (!isLetter(letter)) return [];
  return rows.filter((row) => row.jobs > 0 && letterOf(row.slug) === letter).map(toCompany);
}

export type SystemCompanies = { companies: DirectoryCompany[]; total: number };

// The companies that hire through a system, the most open jobs first, and how many there are in all.
export function readSystemCompanies(
  rows: readonly DirectoryRow[],
  system: ListedSystem,
  limit: number,
): SystemCompanies {
  const found = rows.filter((row) => row.source === system && row.jobs > 0);
  const companies = [...found]
    .sort((a, b) => b.jobs - a.jobs || (a.slug < b.slug ? -1 : a.slug > b.slug ? 1 : 0))
    .slice(0, limit)
    .map(toCompany);
  return { companies, total: found.length };
}
