export const MINUTE_MS = 60_000;
export const HOUR_MS = 60 * MINUTE_MS;
export const DAY_MS = 24 * HOUR_MS;

// Calendar days from `now` to `at` on this clock: 0 is the same day, 1 tomorrow, -1 yesterday.
export function dayOffset(at: number, now: number): number {
  const day = (time: number) => {
    const date = new Date(time);
    return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  };
  return Math.round((day(at) - day(now)) / DAY_MS);
}

export function retryAfterHeader(retryAfterMs: number): Record<string, string> {
  return { "Retry-After": String(Math.max(1, Math.ceil(retryAfterMs / 1000))) };
}

export function waitText(retryAfterMs: number): string {
  const minutes = Math.max(1, Math.ceil(retryAfterMs / 60_000));
  return minutes === 1 ? "1 minute" : `${minutes} minutes`;
}

export function waitLong(retryAfterMs: number): string {
  if (retryAfterMs < HOUR_MS) return waitText(retryAfterMs);
  const hours = Math.ceil(retryAfterMs / HOUR_MS);
  return hours === 1 ? "1 hour" : `${hours} hours`;
}
