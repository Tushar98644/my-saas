import { fail, NO_STORE } from "@/lib/api/respond";
import type { Parts } from "@/db/together";
import { clientIp, deviceId, ipBucket } from "@/lib/http";
import { log } from "@/lib/log";
import { burstLimit } from "@/lib/limits/burst-limit";
import {
  limitsBeside,
  retryAfterHeader,
  waitText,
  type RateLimitResult,
} from "@/lib/limits/rate-limit";

export type LimitScope = "ip" | "device";
export type LimitHit = { scope: LimitScope; result: RateLimitResult };

export type NetworkDeviceLimit = {
  key: string;
  logAs: string;
  ip: number;
  device: number;
  windowMs: number;
};

// Rows wanted from the statement that counts the call, handed to `found` when it could be run.
export type ReadBeside = { parts: Parts; found: (rows: Record<string, unknown[]>) => void };

// Network first, so a flood without cookies stops before adding a device row per request.
export async function limitNetworkThenDevice(
  req: Request,
  limits: NetworkDeviceLimit,
  beside?: ReadBeside,
): Promise<LimitHit | null> {
  const { key, windowMs } = limits;
  const device = await deviceId();
  let hit: LimitHit | null = null;
  try {
    const { refused, rows } = await limitsBeside(
      [
        { key: `${key}:ip:${ipBucket(clientIp(req))}`, max: limits.ip, windowMs },
        { key: `${key}:device:${device.id}`, max: limits.device, windowMs },
      ],
      beside?.parts ?? {},
    );
    beside?.found(rows);
    hit = refused && { scope: refused.index === 0 ? "ip" : "device", result: refused.result };
  } catch (error) {
    // The key holds the IP address, so only the error goes to the log.
    log.warn(`${limits.logAs}.rate_limit_unavailable`, {}, error);
  }
  if (hit?.scope !== "ip") device.keep();
  return hit;
}

// The answer to somebody past an hourly limit on what they save.
export const tooManyWrites = (what: string) => (limit: RateLimitResult) =>
  fail(
    "rate_limited",
    `That's a lot of ${what} in one hour. Try again in ${waitText(limit.retryAfterMs)}.`,
    429,
    retryAfterHeader(limit.retryAfterMs),
  );

// A quick count in this server's memory, for reads the app makes many of.
export function limitPerMinute(
  key: string,
  perMinute: number,
  message = "That's a lot of searches at once. Try again in a minute.",
): Response | null {
  const limit = burstLimit(key, perMinute, 60_000);
  if (limit.allowed) return null;
  return fail("rate_limited", message, 429, {
    ...NO_STORE,
    ...retryAfterHeader(limit.retryAfterMs),
  });
}

// Kept in @/lib/http so light routes (MCP) can bucket an address without loading the database.
export { ipBucket };
