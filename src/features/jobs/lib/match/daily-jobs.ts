import type { AccountLimit } from "@/features/auth/lib/session";
import { fail, NO_STORE } from "@/lib/api/respond";
import { retryAfterHeader, waitLong, type RateLimitResult } from "@/lib/limits/rate-limit";
import { log } from "@/lib/log";
import { DAY_MS } from "@/lib/time";

// How much of the job list one account may take in a day, so that no account, paid or not, can carry the list off
// (2026-12-22: before this a Pro account could ask for 3,000 apply links a minute, all of them in seven hours). Counted
// in the database, in the statement that signs the account in, so no server and no restart starts the count again.
// Far above a person's day: 100 pages of matches, or 20 full lists.
export const DAILY_JOBS = {
  // Apply links, by the jobs asked about, whichever page asked.
  links: 2_000,
  // Whole posts opened one by one.
  posts: 500,
  // Pages after the first of any public list, 20 jobs each.
  pages: 200,
} as const;

export const dailyJobs = (kind: keyof typeof DAILY_JOBS, cost = 1): AccountLimit => ({
  key: `daily-${kind}:user:`,
  max: DAILY_JOBS[kind],
  windowMs: DAY_MS,
  cost,
});

export function tooManyJobs({ retryAfterMs }: RateLimitResult): Response {
  // A person rarely gets here: worth a look in the logs.
  log.warn("jobs.daily_limited", {});
  return fail(
    "rate_limited",
    `You've reached today's limit for opening jobs. Try again in ${waitLong(retryAfterMs)}.`,
    429,
    { ...NO_STORE, ...retryAfterHeader(retryAfterMs) },
  );
}
