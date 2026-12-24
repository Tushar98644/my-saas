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

// Counted in the database, so no restart starts it again: no account may carry the list off.
export const DAILY_JOBS = {
  links: 2_000,
  posts: 500,
  pages: 500,
} as const;

export const FREE_DAILY_JOBS = { posts: 20, pages: 120 } as const;

const NEW_ACCOUNTS = 10_000;
const FREE_ACCOUNTS = 3 * NEW_ACCOUNTS;

export const dailyJobs = (kind: keyof typeof DAILY_JOBS, cost = 1): readonly AccountLimit[] => {
  const own = { key: `daily-${kind}:user:`, max: DAILY_JOBS[kind], windowMs: DAY_MS, cost };
  if (kind === "links") return [own];
  const free = { ...own, key: `daily-${kind}-free:user:`, max: FREE_DAILY_JOBS[kind], when: FREE };
  // Each is counted only after the one before, so the one for fewer accounts comes last.
  const every = freeAccountsTotal(kind, FREE_ACCOUNTS);
  return [own, free, every, newAccountsTotal(kind, NEW_ACCOUNTS)];
};

// Counted after the answer, so a burst can pass the day's number once.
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

// Counted in the ranking's own statement; the matches go out only once `allowed` says so.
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
