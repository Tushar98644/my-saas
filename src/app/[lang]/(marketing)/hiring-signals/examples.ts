import "server-only";
import { getDb } from "@/db/client";
import { companiesHiring, type HiringSignals } from "@/features/jobs/lib/companies/hiring-signals";
import { cachedForRun } from "@/features/jobs/lib/companies/public-cache";
import { log } from "@/lib/log";

export const EXAMPLE_QUERIES = ["data engineer", "rust", "product designer"] as const;
export const EXAMPLE_ROWS = 5;

export type HiringExample = HiringSignals & { query: string };

// One query at a time: the local database has a single connection.
const dailyExamples = cachedForRun(
  "hiring-signals-examples",
  async (): Promise<HiringExample[]> => {
    const db = await getDb();
    const now = Date.now();
    const examples: HiringExample[] = [];
    for (const query of EXAMPLE_QUERIES) {
      const found = await companiesHiring(db, { q: query }, now);
      examples.push({ ...found, query, companies: found.companies.slice(0, EXAMPLE_ROWS) });
    }
    return examples;
  },
);

// Null when the database can't answer, so the page still renders.
export async function loadHiringExamples(): Promise<HiringExample[] | null> {
  try {
    return await dailyExamples();
  } catch (error) {
    log.warn("hiring_signals.examples_unavailable", {}, error);
    return null;
  }
}
