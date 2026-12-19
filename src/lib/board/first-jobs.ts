import { getDb } from "@/db/client";
import { cachedForDay } from "@/lib/job-feed/public-cache";
import { keptRead } from "@/lib/job-feed/public-pages-load";
import { log } from "@/lib/log";
import { boardPage, type BoardResponse } from "./board";
import { boardCompanies, type CompaniesResponse } from "./companies";
import { parseBoardQuery, parseCompaniesQuery } from "./query";

// One read for the home page in every language, dropped by the daily job run.
const newestJobs = cachedForDay("board.first_jobs", async (): Promise<BoardResponse> => {
  const parsed = parseBoardQuery(new URLSearchParams());
  if (!parsed.ok) throw new Error(parsed.message);
  return boardPage(await getDb(), parsed.query);
});

const firstOnes = cachedForDay("board.first_companies", async (): Promise<CompaniesResponse> => {
  const parsed = parseCompaniesQuery(new URLSearchParams());
  if (!parsed.ok) throw new Error(parsed.message);
  return boardCompanies(await getDb(), parsed.query);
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

// The companies with the most open jobs, for the Companies page's own HTML.
export const firstCompanies = () => forPage(firstOnes, "board.first_companies_failed");
