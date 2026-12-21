import type { RateLimitResult } from "@/lib/limits/rate-limit";

// Per instance and best-effort: for beacons, where a database write per call would cost more than abuse does.
const MAX_KEYS = 10_000;

const windows = new Map<string, { start: number; count: number }>();

export function burstAllowed(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): boolean {
  const start = Math.floor(now / windowMs) * windowMs;
  const entry = windows.get(key);
  if (entry && entry.start === start) {
    entry.count += 1;
    return entry.count <= limit;
  }
  if (windows.size >= MAX_KEYS) windows.clear();
  windows.set(key, { start, count: 1 });
  return true;
}

// The same, answering as rateLimit() does. For reads: anything that costs money, or a sign-in, counts in the database.
export function burstLimit(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
): RateLimitResult {
  const allowed = burstAllowed(key, limit, windowMs, now);
  return {
    allowed,
    remaining: Math.max(0, limit - (windows.get(key)?.count ?? 0)),
    retryAfterMs: allowed ? 0 : windowMs - (now % windowMs),
  };
}

export function resetBurstLimitsForTests(): void {
  windows.clear();
}
