import { clientIp, ipBucket } from "@/lib/http";
import { burstLimit } from "@/lib/burst-limit";
import type { RateLimitResult } from "@/lib/rate-limit";
import { HOUR_MS } from "@/lib/time";

// Per network only: a device cookie would make every answer uncacheable. Only CDN misses reach here. Counted in this
// server's memory: a row written per question made the database the slowest part of an answer that needs no database.
export const BOARD_LIMITS = { perIpPerHour: 1200 } as const;

export function limitBoard(req: Request, now = Date.now()): RateLimitResult | null {
  const limit = burstLimit(
    `board:ip:${ipBucket(clientIp(req))}`,
    BOARD_LIMITS.perIpPerHour,
    HOUR_MS,
    now,
  );
  return limit.allowed ? null : limit;
}

// The same answer for everyone: the CDN keeps each query 15 minutes and may serve it an hour past that while it
// asks again; browsers keep it a minute.
export const BOARD_CACHE = "public, max-age=60, s-maxage=900, stale-while-revalidate=3600";
export const BOARD_JOB_CACHE = "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400";
export const BOARD_POST_CACHE =
  "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400";
export const REDIRECT_CACHE = "public, max-age=3600, s-maxage=86400";
export const BAD_CACHE = "public, max-age=300, s-maxage=3600";
