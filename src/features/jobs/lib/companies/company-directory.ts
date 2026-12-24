import type { HiringSystemId } from "@/features/jobs/lib/ats/types";
import { isAtsId } from "@/content/ats";
import type { DirectoryRow } from "./company-page-files";
import { BOARD_SOURCES, type BoardSource } from "../types";

export const DIGITS = "0-9";
export const LETTERS: readonly string[] = [..."abcdefghijklmnopqrstuvwxyz", DIGITS];

export const isLetter = (value: string): boolean => LETTERS.includes(value);

export const letterOf = (slug: string): string => (/^[a-z]/.test(slug) ? slug[0]! : DIGITS);

export function lettersOf(slugs: Iterable<string>): string[] {
  const found = new Set<string>();
  for (const slug of slugs) found.add(letterOf(slug));
  return LETTERS.filter((letter) => found.has(letter));
}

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

// The count is checked too, so the directory never links a noindex page.
export function readLetter(rows: readonly DirectoryRow[], letter: string): DirectoryCompany[] {
  if (!isLetter(letter)) return [];
  return rows.filter((row) => row.jobs > 0 && letterOf(row.slug) === letter).map(toCompany);
}

export type SystemCompanies = { companies: DirectoryCompany[]; total: number };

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
