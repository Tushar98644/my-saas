import type { Db } from "@/db/client";
import { logoOf } from "@/features/companies/lib/facts/logos";
import { listingIdOf } from "@/features/jobs/lib/store/codes";
import { companySlug } from "@/features/jobs/lib/companies/public-pages";
import { limitPerMinute } from "@/lib/api/limits";
import { boardJobOf, type BoardJob } from "./board";
import { PARTS, type BoardPart } from "./board-file";
import { boardData } from "./data";
import { preparedFor } from "./search";

// What a card on My jobs adds to a job it already has: the pay as posted, the place, where the work is done and its
// company's logo. The same public facts the board shows, read from the scan alone (no card, link or post).

export const FACTS_MAX = 40;
// How often one account may ask for them (GET /api/jobs/facts, POST /api/start).
export const factsLimit = (userId: string): Response | null =>
  limitPerMinute(`jobs-facts:user:${userId}`, 30);

// What a row of the board reads when no card says it (board.ts rowFacts).
const FACTS_PARTS: BoardPart[] = [
  ...PARTS.list,
  ...(["id", "byId", "occ", "city", "places", "placeTokens"] as const),
  ...(["facts", "company", "names", "skillAt", "skills"] as const),
];

export type JobFacts = Pick<BoardJob, "pay" | "workplace" | "logo" | "place">;
export type JobFactsResponse = {
  // By public job id; a job the board no longer lists is left out.
  jobs: Record<string, JobFacts>;
  // By company name as it was asked; null when it has no logo.
  logos: Record<string, string | null>;
};

export async function jobFacts(
  db: Db,
  ids: readonly string[],
  companies: readonly string[],
  now = Date.now(),
): Promise<JobFactsResponse> {
  // The companies' logos come with it.
  const data = await boardData(db, ids.length > 0 ? FACTS_PARTS : []);
  const jobs: Record<string, JobFacts> = {};
  if (ids.length > 0) {
    const prep = preparedFor(data, now);
    for (const publicId of ids) {
      const id = listingIdOf(publicId);
      const row = id === null ? -1 : data.rowOf(id);
      if (row < 0 || prep.shown[row] !== 1) continue;
      const { pay, workplace, logo, place } = boardJobOf(prep, row, undefined, now);
      jobs[publicId] = { pay, workplace, logo, place };
    }
  }
  return {
    jobs,
    logos: Object.fromEntries(companies.map((name) => [name, logoOf(companySlug(name) || null)])),
  };
}
