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

// SAP SuccessFactors career sites (parsers/successfactors.ts): the search pages, newest first, then the site's job
// feed for the post text it carries. A job the feed lacks goes in from its list entry (store.ts listOnlyRows) and its
// post is read live when someone opens it (full-post.ts).
export const SF_LIMITS = {
  // At 10 to 25 jobs a page, 1 s a request; readMs ends a slower site's read first, and what it read is kept.
  perBoard: STORE_LIMITS.worldwide ? 10_000 : 100,
  // A site's whole read, so one large site can't hold a worker for the run.
  readMs: 12 * 60_000,
  saveMarginMs: 15_000,
  // A day read stops at the first page whose jobs are all stored; this many pages at most.
  dayPages: 10,
} as const;

// feed: the XML job feed, which the site builds as it is asked: up to 2 minutes for a large employer.
export type SfFetch = Record<"text" | "feed", (url: URL) => Promise<string>>;

export type SfRead = { raws: RawJob[]; partial: boolean; incremental: boolean; company: string };

export type SfReadOptions = { deadline: number; full: boolean };

// A 429 or a challenge from the site: the read stops where it is (the jobs listed so far are kept, nothing is closed).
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
      // The first page must answer; a later one that fails ends the list where it is.
      if (page === 0 || !isStop(error)) throw error;
      break;
    }
    if (dayRead) {
      const stored = await storedHashes(found.map((job) => job.externalId));
      news ||= found.some((job) => !stored.has(job.externalId));
      // Not read yet: the whole list.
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
    // Done: an empty page, a page that adds nothing (a site that repeats its last page), or the total reached.
    if (found.length === 0 || listed.size === before || (total !== null && startrow >= total)) {
      whole = true;
      break;
    }
  }
  let posts = new Map<string, SfPost>();
  // Not on a day without a new job: a feed can take minutes and 100 MB, and only new jobs wait for their post.
  if (Date.now() < stopAt && (news || listed.size === 0)) {
    try {
      posts = parseSfFeed(await get.feed(new URL(sfFeedUrl(host))), host);
    } catch (error) {
      // The feed only adds text to a list; where it is the list, a failed read must not look like a site without jobs.
      if (listed.size === 0) throw error;
    }
  }
  // A search page without rows, or with far fewer than its own total (a script widget): the feed is the list, whole.
  if (posts.size > 0 && listed.size < Math.max(1, whole ? (total ?? 0) / 2 : 0))
    return { raws: feedJobs(posts, company), partial: false, incremental: false, company };
  const raws = [...listed.values()].map((job) => ({
    ...withPost(job, posts.get(job.externalId)),
    company,
  }));
  // A list cut short (the cap, the time or a refusing page) closes nothing it didn't reach.
  return { raws, partial: false, incremental: dayRead || !whole, company };
}
