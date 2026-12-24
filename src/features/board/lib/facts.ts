import type { Db } from "@/db/client";
import { logoOf } from "@/features/companies/lib/facts/logos";
import { listingIdOf } from "@/features/jobs/lib/store/codes";
import { companySlug } from "@/features/jobs/lib/companies/public-pages";
import { limitPerMinute } from "@/lib/api/limits";
import { boardJobOf, type BoardJob } from "./board";
import { PARTS, type BoardPart } from "./board-file";
import { boardData } from "./data";
import { preparedFor } from "./search";

export const FACTS_MAX = 40;
export const factsLimit = (userId: string): Response | null =>
  limitPerMinute(`jobs-facts:user:${userId}`, 30);

const FACTS_PARTS: BoardPart[] = [
  ...PARTS.list,
  ...(["id", "byId", "occ", "city", "places", "placeTokens"] as const),
  ...(["facts", "company", "names", "skillAt", "skills"] as const),
];

export type JobFacts = Pick<BoardJob, "pay" | "workplace" | "logo" | "place">;
export type JobFactsResponse = {
  jobs: Record<string, JobFacts>;
  logos: Record<string, string | null>;
};

export async function jobFacts(
  db: Db,
  ids: readonly string[],
  companies: readonly string[],
  now = Date.now(),
): Promise<JobFactsResponse> {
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
