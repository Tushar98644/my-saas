import { JobReadError } from "@/lib/jobs/errors";
import { contentHash } from "./normalize";
import {
  countryFacet,
  isTargetCountry,
  parseWorkdayJob,
  parseWorkdayList,
  workdayJobUrl,
  workdayExternalId,
  workdayListBody,
  workdayListingJob,
  workdayListUrl,
  workdayRobotsUrl,
  WORKDAY_PAGE_SIZE,
  type WorkdayBoard,
  type WorkdayListing,
} from "./parsers/workday";
import type { RawJob } from "./parsers";
import { robotsAllows } from "./robots";
import { STORE_LIMITS } from "./store";

export const WORKDAY_LIMITS = {
  // Newest first, US jobs, then the other target countries, then the rest, so one giant tenant can't crowd out the others.
  // The CI job database (worldwide round, 2026-12-18) keeps 5,000 a site: the 286 seeded sites alone list 243K jobs.
  perBoard: STORE_LIMITS.worldwide ? 5_000 : 100,
  // Each post is its own request, read only when the job is new or its listing changed.
  postsPerRead: 120,
  readMs: 180_000,
  saveMarginMs: 15_000,
  startBeforeMs: 60_000,
  // CI only: post reads one Workday shard (wd1, wd5, ...) may make in a run, over all its sites. The list adds the jobs
  // without them (STORE_LIMITS.listOnlyRows), so the posts can wait for a later run or the person who opens the job.
  postsPerShard: 1_500,
  // A day read stops at the first page whose jobs are all stored; this many pages at most.
  dayPages: 10,
} as const;

// How a read goes: a day read lists only the newest jobs, a full read (weekly, on the site's own day) the whole list.
export type WorkdayReadOptions = {
  readAt: number;
  deadline: number;
  full?: boolean;
  // Post reads left for the site's shard this run (shared by its sites); none means no shard budget.
  posts?: { left: number };
  // robots.txt by host, once a run: a tenant's sites share their host.
  robots?: Map<string, Promise<string | null>>;
};

// A Cloudflare challenge or a 429 from a Workday shard: the whole shard is done for the run (scripts/discover-workday.ts
// saw one challenged shard answer every tenant with a challenge for about half an hour).
export function isShardStop(error: unknown): boolean {
  return (
    error instanceof JobReadError &&
    error.reason === "blocked" &&
    (error.detail === "challenge" || error.detail === "http_429")
  );
}

// Each site's full read falls on its own weekday, so a seventh of the sites sweep each day.
export function fullReadDay(token: string, now: number): boolean {
  let hash = 0;
  for (const char of token) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return Math.floor(now / 86_400_000) % 7 === Math.abs(hash) % 7;
}

export type WorkdayFetch = {
  json: (url: URL, body?: unknown) => Promise<unknown>;
  text: (url: URL) => Promise<string>;
};

export type WorkdayRead = {
  raws: RawJob[];
  partial: boolean;
  // Listed only the newest jobs: saved without closing what it didn't list.
  incremental?: boolean;
  // The shard answered with a challenge or a 429 during the posts: stop it for the run.
  shardStop?: boolean;
};

const ROBOT = "OttoResumeBot";

// The US comes first (owner priority, 2026-11-23), then the other target countries, then the rest.
const FIRST_COUNTRY = "US";

// A missing robots.txt allows everything (RFC 9309); any other failure stops the read.
async function robotsOf(board: WorkdayBoard, get: WorkdayFetch): Promise<string | null> {
  try {
    return await get.text(workdayRobotsUrl(board));
  } catch (error) {
    const missing =
      error instanceof JobReadError &&
      (error.reason === "not_found" ||
        (error.reason === "unreachable" && /^http_4\d\d$/.test(error.detail ?? "")));
    if (missing) return null;
    throw error;
  }
}

async function allowed(
  board: WorkdayBoard,
  get: WorkdayFetch,
  cache?: Map<string, Promise<string | null>>,
): Promise<boolean> {
  let pending = cache?.get(board.host);
  if (!pending) {
    pending = robotsOf(board, get);
    cache?.set(board.host, pending);
  }
  let body: string | null;
  try {
    body = await pending;
  } catch (error) {
    cache?.delete(board.host);
    throw error;
  }
  if (body === null) return true;
  const base = `/wday/cxs/${board.tenant}/${board.site}`;
  return robotsAllows(body, ROBOT, `${base}/jobs`) && robotsAllows(body, ROBOT, `${base}/job/`);
}

type Known = (listings: WorkdayListing[]) => Promise<Map<string, number>>;

// The newest jobs only: pages until one holds no job the store lacks. Undefined when the store holds none of the
// site's jobs on the first page (a site not read yet), so the caller reads it in full.
async function listNew(
  board: WorkdayBoard,
  get: WorkdayFetch,
  known: Known,
): Promise<WorkdayListing[] | undefined> {
  const url = workdayListUrl(board);
  const out = new Map<string, WorkdayListing>();
  let offset = 0;
  for (let page = 0; page < WORKDAY_LIMITS.dayPages; page++) {
    const { listings, total } = parseWorkdayList(await get.json(url, workdayListBody(offset)));
    const stored = await known(listings);
    if (page === 0 && stored.size === 0 && listings.length > 0) return undefined;
    for (const listing of listings) {
      if (out.size >= WORKDAY_LIMITS.perBoard) return [...out.values()];
      if (!out.has(listing.externalPath)) out.set(listing.externalPath, listing);
    }
    offset += listings.length;
    const fresh = listings.filter(
      (listing) => !stored.has(workdayExternalId(board, listing.externalPath)),
    );
    if (fresh.length === 0 || listings.length < WORKDAY_PAGE_SIZE || (total > 0 && offset >= total))
      break;
  }
  return [...out.values()];
}

async function listAll(board: WorkdayBoard, get: WorkdayFetch): Promise<WorkdayListing[]> {
  const url = workdayListUrl(board);
  const first = parseWorkdayList(await get.json(url, workdayListBody(0)));
  const countries = countryFacet(first.facets);
  const values = countries?.values ?? [];
  const target = (code: string | null) => code !== null && isTargetCountry(code);
  const tiers = [
    values.filter((value) => value.code === FIRST_COUNTRY),
    values.filter((value) => value.code !== FIRST_COUNTRY && target(value.code)),
    values.filter((value) => !target(value.code)),
  ].filter((tier) => tier.length > 0);
  const passes: (Record<string, string[]> | null)[] =
    countries && tiers.length > 1
      ? tiers.map((tier) => ({ [countries.parameter]: tier.map((value) => value.id) }))
      : [null];

  const out = new Map<string, WorkdayListing>();
  for (const facets of passes) {
    let page = facets ? parseWorkdayList(await get.json(url, workdayListBody(0, facets))) : first;
    // Only the first page of a search carries its total.
    const total = page.total;
    let offset = 0;
    for (;;) {
      for (const listing of page.listings) {
        if (out.size >= WORKDAY_LIMITS.perBoard) return [...out.values()];
        if (!out.has(listing.externalPath)) out.set(listing.externalPath, listing);
      }
      offset += page.listings.length;
      const short = page.listings.length < WORKDAY_PAGE_SIZE;
      if (page.listings.length === 0 || (total > 0 ? offset >= total : short)) break;
      page = parseWorkdayList(await get.json(url, workdayListBody(offset, facets ?? {})));
    }
  }
  return [...out.values()];
}

export async function readWorkday(
  board: WorkdayBoard,
  company: string,
  get: WorkdayFetch,
  storedHashes: (externalIds: string[]) => Promise<Map<string, number>>,
  { readAt, deadline, full = true, posts: shardPosts, robots }: WorkdayReadOptions,
): Promise<WorkdayRead> {
  if (!(await allowed(board, get, robots))) throw new JobReadError("blocked", { detail: "robots" });
  const known: Known = (listings) =>
    storedHashes(listings.map((listing) => workdayExternalId(board, listing.externalPath)));
  const newest = full ? undefined : await listNew(board, get, known);
  const incremental = newest !== undefined;
  const listings = newest ?? (await listAll(board, get));
  const listed = listings.flatMap((listing) => {
    const raw = workdayListingJob(board, listing, company, readAt);
    return raw ? [{ listing, raw }] : [];
  });
  const stored = await storedHashes(listed.map(({ raw }) => raw.externalId));
  // CI: a job the posts can't reach this run still goes in from its list entry (store.ts listOnlyRows).
  const listOnly = STORE_LIMITS.listOnlyRows;
  const stopAt = Math.min(
    deadline - WORKDAY_LIMITS.saveMarginMs,
    Date.now() + WORKDAY_LIMITS.readMs,
  );

  // Sites post one job many times under one title and place; the store keeps one, so only one is read.
  const twin = (listing: WorkdayListing) => `${listing.title}\u0000${listing.locationsText}`;
  const kept = new Set(
    listed.filter(({ raw }) => stored.has(raw.externalId)).map(({ listing }) => twin(listing)),
  );

  const raws: RawJob[] = [];
  let posts = 0;
  let partial = false;
  let shardStop = false;
  let postsDone = false;
  for (const { listing, raw } of listed) {
    const known = stored.has(raw.externalId);
    if (stored.get(raw.externalId) === contentHash(raw)) {
      raws.push(raw);
      continue;
    }
    if (!known && kept.has(twin(listing))) continue;
    const budgetGone = shardPosts !== undefined && shardPosts.left <= 0;
    if (postsDone || budgetGone || posts >= WORKDAY_LIMITS.postsPerRead || Date.now() >= stopAt) {
      postsDone = true;
      // Without list-only rows a new job waits for its post, so the site is read again soon.
      if (!listOnly) partial = true;
      if (known || listOnly) {
        raws.push(raw);
        kept.add(twin(listing));
      }
      continue;
    }
    posts += 1;
    if (shardPosts) shardPosts.left -= 1;
    kept.add(twin(listing));
    try {
      const job = parseWorkdayJob(
        await get.json(workdayJobUrl(board, listing.externalPath)),
        board,
        listing,
        company,
        readAt,
      );
      if (job) raws.push(job);
    } catch (error) {
      const reason = error instanceof JobReadError ? error.reason : null;
      // A post that closed since the list just drops; a slow or refusing host ends this read's posts.
      if (reason !== "not_found" && (known || listOnly)) raws.push(raw);
      if (reason === "timeout" || reason === "blocked") {
        partial = true;
        postsDone = true;
      }
      if (isShardStop(error)) shardStop = true;
    }
  }
  return { raws, partial, incremental, shardStop };
}
