import { JobReadError } from "@/features/jobs/lib/posting/errors";
import { parsePhenomSearch, PHENOM_PAGE_SIZE, phenomSearchUrl } from "./parsers/phenom";
import type { PhenomSite } from "./careers";
import type { RawJob } from "./parsers";
import { STORE_LIMITS } from "../store/store";

// Phenom career sites (parsers/phenom.ts): the search page, 10 jobs a page, in the site's own order (not by date), so
// every read lists the whole site; it is read every other day (ingest.ts refreshAfter). The post is read live when
// someone opens the job (full-post.ts).
export const PHENOM_LIMITS = {
  // 300 pages at 1 s a request: 5 minutes.
  perBoard: STORE_LIMITS.worldwide ? 3_000 : 100,
  readMs: 8 * 60_000,
  saveMarginMs: 15_000,
} as const;

export type PhenomRead = { raws: RawJob[]; incremental: boolean };

const isStop = (error: unknown) =>
  error instanceof JobReadError &&
  (error.reason === "blocked" || error.reason === "timeout" || error.reason === "unreachable");

export async function readPhenom(
  site: PhenomSite,
  company: string,
  get: { text: (url: URL) => Promise<string> },
  deadline: number,
): Promise<PhenomRead> {
  const stopAt = Math.min(deadline - PHENOM_LIMITS.saveMarginMs, Date.now() + PHENOM_LIMITS.readMs);
  const listed = new Map<string, RawJob>();
  let whole = false;
  for (let from = 0; ; from += PHENOM_PAGE_SIZE) {
    let jobs: RawJob[];
    let total: number;
    try {
      ({ jobs, total } = parsePhenomSearch(
        await get.text(new URL(phenomSearchUrl(site, from))),
        site,
        company,
      ));
    } catch (error) {
      // The first page must answer; a later one that fails ends the list where it is.
      if (from === 0 || !isStop(error)) throw error;
      break;
    }
    const before = listed.size;
    for (const job of jobs) {
      if (listed.size >= PHENOM_LIMITS.perBoard) break;
      listed.set(job.externalId, job);
    }
    if (listed.size >= PHENOM_LIMITS.perBoard || Date.now() >= stopAt) break;
    if (jobs.length === 0 || listed.size === before || from + PHENOM_PAGE_SIZE >= total) {
      whole = true;
      break;
    }
  }
  // A list cut short closes nothing it didn't reach.
  return { raws: [...listed.values()], incremental: !whole };
}
