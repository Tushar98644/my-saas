import { JobReadError } from "@/features/jobs/lib/posting/errors";
import { contentHash, olderHash } from "./normalize";
import {
  countryFacet,
  filedWorkdayJob,
  isTargetCountry,
  parseWorkdayJob,
  parseWorkdayList,
  splitSearch,
  workdayJobUrl,
  workdayExternalId,
  workdayListBody,
  workdayListingJob,
  workdayListUrl,
  workdayRobotsUrl,
  WORKDAY_PAGE_SIZE,
  WORKDAY_SEARCH_MOST,
  type WorkdayListing,
  type WorkdayPage,
} from "./parsers/workday";
import type { WorkdayBoard } from "./careers";
import type { RawJob } from "./parsers";
import { robotsAllows } from "./robots";
import type { WorkdayPosts } from "./workday-posts";
import { STORE_LIMITS } from "../store/store";
import { DAY_MS } from "@/lib/time";

export const WORKDAY_LIMITS = {
  // US jobs first, then the other target countries, so one giant tenant can't crowd out the others.
  perBoard: STORE_LIMITS.worldwide ? 20_000 : 100,
  perBoardElsewhere: 5_000,
  postsPerRead: 120,
  readMs: 180_000,
  saveMarginMs: 15_000,
  startBeforeMs: 60_000,
  // For a whole shard in a run: the list adds jobs without their posts, so those can wait.
  postsPerShard: 750,
  dayPages: 10,
} as const;

export type WorkdayReadOptions = {
  readAt: number;
  deadline: number;
  full?: boolean;
  posts?: { left: number };
  robots?: Map<string, Promise<string | null>>;
  filed?: () => Promise<WorkdayPosts | null>;
};

// A challenged shard answers every tenant with a challenge for about half an hour.
export function isShardStop(error: unknown): boolean {
  return (
    error instanceof JobReadError &&
    error.reason === "blocked" &&
    (error.detail === "challenge" || error.detail === "http_429")
  );
}

export function tokenHash(token: string): number {
  let hash = 0;
  for (const char of token) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return Math.abs(hash);
}

export const onItsDay = (token: string, now: number): boolean =>
  tokenHash(token) % 2 === Math.floor(now / DAY_MS) % 2;

// Each site has its own weekday; one not read that day lists everything on its next read.
export function fullReadDay(token: string, now: number, readBefore: number | null = null): boolean {
  const day = Math.floor(now / DAY_MS);
  const since = (((day - (tokenHash(token) % 7)) % 7) + 7) % 7;
  return since === 0 || (readBefore !== null && Math.floor(readBefore / DAY_MS) < day - since);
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
  shardStop?: boolean;
};

const ROBOT = "OttoResumeBot";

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

const SPLITS = 3;

// Cut short at stopAt, whole is false and what it didn't reach is not closed.
async function listAll(
  board: WorkdayBoard,
  get: WorkdayFetch,
  stopAt: number,
): Promise<{ listings: WorkdayListing[]; whole: boolean }> {
  const url = workdayListUrl(board);
  const ask = async (offset: number, facets: Record<string, string[]>) =>
    parseWorkdayList(await get.json(url, workdayListBody(offset, facets)));
  const out = new Map<string, WorkdayListing>();
  let whole = true;
  let most: number = WORKDAY_LIMITS.perBoard;

  const read = async (
    facets: Record<string, string[]>,
    first: WorkdayPage,
    splits = SPLITS,
  ): Promise<boolean> => {
    // Only the first page of a search carries its total.
    const { total } = first;
    const parts =
      total >= WORKDAY_SEARCH_MOST && splits > 0 ? splitSearch(first.facets, facets) : null;
    if (parts) {
      for (const ids of parts.groups) {
        const part = { ...facets, [parts.parameter]: ids };
        if (!(await read(part, await ask(0, part), splits - 1))) return false;
      }
      return true;
    }
    let page = first;
    let offset = 0;
    for (;;) {
      for (const listing of page.listings) {
        if (out.size >= most) return false;
        if (!out.has(listing.externalPath)) out.set(listing.externalPath, listing);
      }
      offset += page.listings.length;
      const short = page.listings.length < WORKDAY_PAGE_SIZE;
      if (page.listings.length === 0 || (total > 0 ? offset >= total : short)) return true;
      if (Date.now() >= stopAt) {
        whole = false;
        return false;
      }
      page = await ask(offset, facets);
    }
  };

  const first = await ask(0, {});
  const countries = countryFacet(first.facets);
  const values = countries?.values ?? [];
  const target = (code: string | null) => code !== null && isTargetCountry(code);
  const tiers = [
    values.filter((value) => value.code === FIRST_COUNTRY),
    values.filter((value) => value.code !== FIRST_COUNTRY && target(value.code)),
    values.filter((value) => !target(value.code)),
  ].filter((tier) => tier.length > 0);
  if (countries && tiers.length > 1)
    for (const tier of tiers) {
      if (!tier.some((value) => target(value.code)))
        most = Math.min(most, out.size + WORKDAY_LIMITS.perBoardElsewhere);
      const facets = { [countries.parameter]: tier.map((value) => value.id) };
      if (!(await read(facets, await ask(0, facets)))) break;
    }
  else await read({}, first);
  return { listings: [...out.values()], whole };
}

export async function readWorkday(
  board: WorkdayBoard,
  company: string,
  get: WorkdayFetch,
  storedHashes: (externalIds: string[]) => Promise<Map<string, number>>,
  { readAt, deadline, full = true, posts: shardPosts, robots, filed }: WorkdayReadOptions,
): Promise<WorkdayRead> {
  if (!(await allowed(board, get, robots))) throw new JobReadError("blocked", { detail: "robots" });
  const known: Known = (listings) =>
    storedHashes(listings.map((listing) => workdayExternalId(board, listing.externalPath)));
  const newest = full ? undefined : await listNew(board, get, known);
  const all = newest ? null : await listAll(board, get, deadline - WORKDAY_LIMITS.saveMarginMs);
  const listings = newest ?? all!.listings;
  const incremental = newest !== undefined || !all!.whole;
  const listed = listings.flatMap((listing) => {
    const raw = workdayListingJob(board, listing, company, readAt);
    return raw ? [{ listing, raw }] : [];
  });
  const stored = await storedHashes(listed.map(({ raw }) => raw.externalId));
  const listOnly = STORE_LIMITS.listOnlyRows;
  const wanting = listed.some(({ raw }) => stored.get(raw.externalId) !== contentHash(raw));
  const file = wanting ? ((await filed?.()) ?? null) : null;
  // Counted from here, as the first sites wait minutes for the file.
  const stopAt = Math.min(
    deadline - WORKDAY_LIMITS.saveMarginMs,
    Date.now() + WORKDAY_LIMITS.readMs,
  );

  // Sites post one job many times under one title and place, so only one is read.
  const twin = (listing: WorkdayListing) => `${listing.title}\u0000${listing.locationsText}`;
  const kept = new Set(
    listed.filter(({ raw }) => stored.has(raw.externalId)).map(({ listing }) => twin(listing)),
  );

  const raws: RawJob[] = [];
  let posts = 0;
  let partial = all !== null && !all.whole;
  let shardStop = false;
  let postsDone = false;
  for (const { listing, raw } of listed) {
    const known = stored.has(raw.externalId);
    const hash = stored.get(raw.externalId);
    if (hash === contentHash(raw)) {
      raws.push(raw);
      continue;
    }
    if (!known && kept.has(twin(listing))) continue;
    const post = file?.find(board, listing.externalPath);
    const whole = post && filedWorkdayJob(post, board, listing, company, readAt);
    if (whole) {
      raws.push(whole);
      kept.add(twin(listing));
      continue;
    }
    if (hash === olderHash(raw)) {
      raws.push(raw);
      continue;
    }
    const budgetGone = shardPosts !== undefined && shardPosts.left <= 0;
    if (postsDone || budgetGone || posts >= WORKDAY_LIMITS.postsPerRead || Date.now() >= stopAt) {
      postsDone = true;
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
