import { JobReadError } from "@/features/jobs/lib/posting/errors";
import {
  feedJobs,
  parseSfFeed,
  parseSfSearch,
  sfFeedUrl,
  sfSearchUrl,
  withPost,
  type SfPost,
} from "./parsers/successfactors";
import type { RawJob } from "./parsers";
import { STORE_LIMITS } from "../store/store";

export const SF_LIMITS = {
  perBoard: STORE_LIMITS.worldwide ? 10_000 : 100,
  // A site's whole read, so one large site can't hold a worker for the run.
  readMs: 12 * 60_000,
  saveMarginMs: 15_000,
  dayPages: 10,
} as const;

// feed: the site builds it as it is asked, up to 2 minutes for a large employer.
export type SfFetch = Record<"text" | "feed", (url: URL) => Promise<string>>;

export type SfRead = { raws: RawJob[]; partial: boolean; incremental: boolean; company: string };

export type SfReadOptions = { deadline: number; full: boolean };

// A 429 or a challenge stops the read: the jobs listed so far are kept, nothing is closed.
const isStop = (error: unknown) =>
  error instanceof JobReadError &&
  (error.reason === "blocked" || error.reason === "timeout" || error.reason === "unreachable");

export async function readSuccessFactors(
  host: string,
  company: string,
  get: SfFetch,
  storedHashes: (externalIds: string[]) => Promise<Map<string, number>>,
  { deadline, full }: SfReadOptions,
): Promise<SfRead> {
  const stopAt = Math.min(deadline - SF_LIMITS.saveMarginMs, Date.now() + SF_LIMITS.readMs);
  const listed = new Map<string, RawJob>();
  let total: number | null = null;
  let whole = false;
  let dayRead = !full;
  let news = full;
  for (let page = 0, startrow = 0; ; page++) {
    let found: RawJob[];
    try {
      const read = parseSfSearch(
        await get.text(new URL(sfSearchUrl(host, startrow))),
        host,
        company,
      );
      found = read.jobs;
      total ??= read.total;
    } catch (error) {
      if (page === 0 || !isStop(error)) throw error;
      break;
    }
    if (dayRead) {
      const stored = await storedHashes(found.map((job) => job.externalId));
      news ||= found.some((job) => !stored.has(job.externalId));
      if (page === 0 && stored.size === 0 && found.length > 0) dayRead = false;
      else if (found.every((job) => stored.has(job.externalId)) || page + 1 >= SF_LIMITS.dayPages) {
        for (const job of found) listed.set(job.externalId, job);
        break;
      }
    }
    const before = listed.size;
    for (const job of found) {
      if (listed.size >= SF_LIMITS.perBoard) break;
      listed.set(job.externalId, job);
    }
    startrow += found.length;
    if (listed.size >= SF_LIMITS.perBoard || Date.now() >= stopAt) break;
    if (found.length === 0 || listed.size === before || (total !== null && startrow >= total)) {
      whole = true;
      break;
    }
  }
  let posts = new Map<string, SfPost>();
  // Not without a new job: a feed can take minutes and 100 MB, and only new jobs need it.
  if (Date.now() < stopAt && (news || listed.size === 0)) {
    try {
      posts = parseSfFeed(await get.feed(new URL(sfFeedUrl(host))), host);
    } catch (error) {
      // Where the feed is the list, a failed read must not look like a site without jobs.
      if (listed.size === 0) throw error;
    }
  }
  if (posts.size > 0 && listed.size < Math.max(1, whole ? (total ?? 0) / 2 : 0))
    return { raws: feedJobs(posts, company), partial: false, incremental: false, company };
  const raws = [...listed.values()].map((job) => ({
    ...withPost(job, posts.get(job.externalId)),
    company,
  }));
  // A list cut short closes nothing it didn't reach.
  return { raws, partial: false, incremental: dayRead || !whole, company };
}
