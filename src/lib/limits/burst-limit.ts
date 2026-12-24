import type { RateLimitResult } from "@/lib/limits/rate-limit";

// Per instance and best-effort: an attack from thousands of addresses must not push counts out.
const MAX_KEYS = 50_000;

const windows = new Map<string, { start: number; count: number }>();

export function burstAllowed(
  key: string,
  limit: number,
  windowMs: number,
  now = Date.now(),
  cost = 1,
): boolean {
  const start = Math.floor(now / windowMs) * windowMs;
  const entry = windows.get(key);
  if (entry && entry.start === start) {
    entry.count += cost;
    return entry.count <= limit;
  }
  if (windows.size >= MAX_KEYS) dropOldest();
  windows.delete(key);
  windows.set(key, { start, count: cost });
  return cost <= limit;
}

export function burstSpent(key: string, limit: number, windowMs: number, now = Date.now()) {
  const entry = windows.get(key);
  return (
    entry !== undefined &&
    entry.start === Math.floor(now / windowMs) * windowMs &&
    entry.count >= limit
  );
}

// A tenth at a time, never all: a flood of new keys mustn't hand everybody a fresh allowance.
function dropOldest(): void {
  let left = MAX_KEYS / 10;
  for (const key of windows.keys()) {
    if (left-- <= 0) return;
    windows.delete(key);
  }
}

// For reads only: anything that costs money, or a sign-in, counts in the database.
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

export const forgetBurst = (key: string) => void windows.delete(key);

export function resetBurstLimitsForTests(): void {
  windows.clear();
}
