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

// One read for the home page in every language, dropped by the daily job run.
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

// A failed read is never the page that is kept (keptRead): the last good one stays up, and a build with no database
// shows the board's loading state, which the browser then fills.
async function forPage<T>(read: () => Promise<T>, failed: string): Promise<T | null> {
  let found: T | null = null;
  try {
    found = await read();
  } catch (error) {
    log.error(failed, error);
  }
  return keptRead(found);
}

// The newest jobs, for the home page's own HTML.
export const firstJobs = () => forPage(newestJobs, "board.first_jobs_failed");

// How much the whole board holds, for the Pricing page: the same read as the home page's.
export type BoardCounts = Pick<BoardResponse, "total" | "newToday" | "companies">;
export async function boardCounts(): Promise<BoardCounts | null> {
  const found = await firstJobs();
  if (!found || found.total === 0) return null;
  const { total, newToday, companies } = found;
  return { total, newToday, companies };
}

// The companies with the most open jobs, for the Companies page's own HTML.
export const firstCompanies = () => forPage(firstOnes, "board.first_companies_failed");

// What all the jobs pay, for the Salaries page's own HTML.
export const firstSalaries = () => forPage(firstPay, "board.first_salaries_failed");

// Where all the jobs are, for the Map page's own HTML.
export const firstPlaces = () => forPage(firstMap, "board.first_places_failed");
