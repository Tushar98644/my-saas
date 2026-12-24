import { FREE, freeAccountsTotal, newAccountsTotal } from "@/features/auth/lib/free-totals";
import type { AccountLimit } from "@/features/auth/lib/session";
import { afterResponse } from "@/lib/api/after-response";
import { fail, NO_STORE } from "@/lib/api/respond";
import {
  limitPart,
  limitResult,
  rateLimitsAtOnce,
  retryAfterHeader,
  waitLong,
  type RateLimitResult,
} from "@/lib/limits/rate-limit";
import { log } from "@/lib/log";
import { DAY_MS } from "@/lib/time";
import type { Beside } from "./match-cache";

// How much of the job list one account may take in a day, so that no account, paid or not, can carry the list off
// (2026-12-22: before this a Pro account could ask for 3,000 apply links a minute, all of them in seven hours). Counted
// in the database, in the statement that signs the account in, so no server and no restart starts the count again.
// Above a person's longest day: about 1,200 jobs shown, 50 pages read (the next one is asked ahead), 150 opened.
export const DAILY_JOBS = {
  // Apply links, by the jobs asked about, whichever page asked.
  links: 2_000,
  // Whole posts opened one by one.
  posts: 500,
  // Pages after the first of any public list and of the best matches, 20 jobs each.
  // Pro's is one search from its first page to its last (BOARD_MAX_PAGE).
  pages: 500,
} as const;

// The same on Free (owner, 2026-12-23), which gets no links at all.
export const FREE_DAILY_JOBS = { posts: 20, pages: 120 } as const;

// New free accounts together, of posts and of pages.
const NEW_ACCOUNTS = 10_000;
// All free ones together.
const FREE_ACCOUNTS = 3 * NEW_ACCOUNTS;

export const dailyJobs = (kind: keyof typeof DAILY_JOBS, cost = 1): readonly AccountLimit[] => {
  const own = { key: `daily-${kind}:user:`, max: DAILY_JOBS[kind], windowMs: DAY_MS, cost };
  if (kind === "links") return [own];
  const free = { ...own, key: `daily-${kind}-free:user:`, max: FREE_DAILY_JOBS[kind], when: FREE };
  // Each is counted only after the one before, so the one for fewer accounts comes last.
  const every = freeAccountsTotal(kind, FREE_ACCOUNTS);
  return [own, free, every, newAccountsTotal(kind, NEW_ACCOUNTS)];
};

// For a page whose number of links is known only once it is read: one is counted by the route, the rest here, after the
// answer. A burst of them can pass the day's number once, by what a minute allows.
export const countLinks = (userId: string, links: number): Promise<void> =>
  links < 1
    ? Promise.resolve()
    : afterResponse([
        async () => {
          const limit = {
            key: `daily-links:user:${userId}`,
            max: DAILY_JOBS.links,
            windowMs: DAY_MS,
          };
          await rateLimitsAtOnce([{ ...limit, cost: links }]).catch((error) =>
            log.warn("jobs.links_not_counted", {}, error),
          );
        },
      ]);

// The same limit for matches that come with another answer (POST /api/start): counted in the one statement their ranking
// makes, so it costs no trip of its own. They go out only once `allowed` says so.
export function linksBeside(
  userId: string,
  cost: number,
  now: number,
): { beside: Beside; allowed: () => boolean } {
  const limit = { max: DAILY_JOBS.links, windowMs: DAY_MS, cost };
  let count: number | null = null;
  return {
    beside: {
      parts: { links: limitPart({ ...limit, key: `daily-links:user:${userId}` }, now) },
      found: ({ links }) => {
        count = (links as { count: number }[] | undefined)?.[0]?.count ?? null;
      },
    },
    allowed: () => count !== null && limitResult(limit, count, now).allowed,
  };
}

export function tooManyJobs({ retryAfterMs }: RateLimitResult, shared: boolean): Response {
  // A person rarely gets here: worth a look in the logs.
  log.warn("jobs.daily_limited", { shared });
  const wait = waitLong(retryAfterMs);
  return fail(
    "rate_limited",
    shared
      ? `New free accounts have opened all of today's jobs. Try again in ${wait}, or go on with Pro.`
      : `You've reached today's limit of jobs. Try again in ${wait}.`,
    429,
    { ...NO_STORE, ...retryAfterHeader(retryAfterMs) },
  );
}
