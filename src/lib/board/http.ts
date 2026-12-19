import { clientIp, ipBucket } from "@/lib/http";
import { log } from "@/lib/log";
import { rateLimit, type RateLimitResult } from "@/lib/rate-limit";
import { HOUR_MS } from "@/lib/time";

// Per network only: a device cookie would make every answer uncacheable. Only CDN misses reach here.
export const BOARD_LIMITS = { perIpPerHour: 1200 } as const;

export async function limitBoard(req: Request): Promise<RateLimitResult | null> {
  try {
    const result = await rateLimit(
      `board:ip:${ipBucket(clientIp(req))}`,
      BOARD_LIMITS.perIpPerHour,
      HOUR_MS,
    );
    return result.allowed ? null : result;
  } catch (error) {
    // The key holds the IP address, so only the error goes to the log.
    log.warn("board.rate_limit_unavailable", {}, error);
    return null;
  }
}

// The same answer for everyone: the CDN keeps each query 15 minutes and may serve it an hour past that while it
// asks again; browsers keep it a minute.
export const BOARD_CACHE = "public, max-age=60, s-maxage=900, stale-while-revalidate=3600";
export const BOARD_JOB_CACHE = "public, max-age=300, s-maxage=3600, stale-while-revalidate=86400";
export const BOARD_POST_CACHE =
  "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400";
export const REDIRECT_CACHE = "public, max-age=3600, s-maxage=86400";
export const BAD_CACHE = "public, max-age=300, s-maxage=3600";
