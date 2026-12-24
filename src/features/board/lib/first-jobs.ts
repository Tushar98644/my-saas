import { getDb } from "@/db/client";
import { cachedForRun, cachedWithLogos } from "@/features/jobs/lib/companies/public-cache";
import { keptRead } from "@/features/jobs/lib/companies/public-pages-load";
import { log } from "@/lib/log";
import { boardPage, type BoardResponse } from "./board";
import { boardCompanies, type CompaniesResponse } from "./companies";
import { boardPlaces, type PlacesResponse } from "./places";
import {
  parseBoardQuery,
  parseCompaniesQuery,
  parsePlacesQuery,
  parseSalariesQuery,
} from "./query";
import { salariesPage, type SalariesResponse } from "./salaries";

const newestJobs = cachedWithLogos("board.first_jobs", async (): Promise<BoardResponse> => {
  const parsed = parseBoardQuery(new URLSearchParams());
  if (!parsed.ok) throw new Error(parsed.message);
  return boardPage(await getDb(), parsed.query);
});

const firstOnes = cachedWithLogos("board.first_companies", async (): Promise<CompaniesResponse> => {
  const parsed = parseCompaniesQuery(new URLSearchParams());
  if (!parsed.ok) throw new Error(parsed.message);
  return boardCompanies(await getDb(), parsed.query);
});

const firstPay = cachedForRun("board.first_open_salaries", async (): Promise<SalariesResponse> => {
  const parsed = parseSalariesQuery(new URLSearchParams());
  if (!parsed.ok) throw new Error(parsed.message);
  return salariesPage(await getDb(), parsed.query);
});

const firstMap = cachedWithLogos("board.first_places", async (): Promise<PlacesResponse> => {
  const parsed = parsePlacesQuery(new URLSearchParams());
  if (!parsed.ok) throw new Error(parsed.message);
  return boardPlaces(await getDb(), parsed.query);
});

// A failed read is never the page that is kept: the last good one stays up.
async function forPage<T>(read: () => Promise<T>, failed: string): Promise<T | null> {
  let found: T | null = null;
  try {
    found = await read();
  } catch (error) {
    log.error(failed, error);
  }
  return keptRead(found);
}

export const firstJobs = () => forPage(newestJobs, "board.first_jobs_failed");

export type BoardCounts = Pick<BoardResponse, "total" | "newToday" | "companies">;
export async function boardCounts(): Promise<BoardCounts | null> {
  const found = await firstJobs();
  if (!found || found.total === 0) return null;
  const { total, newToday, companies } = found;
  return { total, newToday, companies };
}

export const firstCompanies = () => forPage(firstOnes, "board.first_companies_failed");

export const firstSalaries = () => forPage(firstPay, "board.first_salaries_failed");

export const firstPlaces = () => forPage(firstMap, "board.first_places_failed");
