import { fail, NO_STORE } from "@/lib/api/respond";
import { clientIp, getDeviceId, ipBucket } from "@/lib/http";
import { log } from "@/lib/log";
import { burstLimit } from "@/lib/limits/burst-limit";
import {
  rateLimit,
  retryAfterHeader,
  waitText,
  type RateLimitResult,
} from "@/lib/limits/rate-limit";
import { HOUR_MS } from "@/lib/time";

export type LimitScope = "ip" | "device";
export type LimitHit = { scope: LimitScope; result: RateLimitResult };

export type NetworkDeviceLimit = {
  key: string;
  logAs: string;
  ip: number;
  device: number;
  windowMs: number;
};

// Network first, so a flood without cookies stops before adding a device row per request.
export async function limitNetworkThenDevice(
  req: Request,
  limits: NetworkDeviceLimit,
): Promise<LimitHit | null> {
  const { key, logAs, windowMs } = limits;
  const network = await count(`${key}:ip:${ipBucket(clientIp(req))}`, limits.ip, windowMs, logAs);
  if (network && !network.allowed) return { scope: "ip", result: network };
  const device = await count(
    `${key}:device:${await getDeviceId()}`,
    limits.device,
    windowMs,
    logAs,
  );
  if (device && !device.allowed) return { scope: "device", result: device };
  return null;
}

async function count(
  key: string,
  limit: number,
  windowMs: number,
  logAs: string,
): Promise<RateLimitResult | null> {
  try {
    return await rateLimit(key, limit, windowMs);
  } catch (error) {
    // The key holds the IP address, so only the error goes to the log.
    log.warn(`${logAs}.rate_limit_unavailable`, {}, error);
    return null;
  }
}

export async function limitHourlyWrites(
  key: string,
  perHour: number,
  what: string,
): Promise<Response | null> {
  const limit = await rateLimit(key, perHour, HOUR_MS);
  if (limit.allowed) return null;
  return fail(
    "rate_limited",
    `That's a lot of ${what} in one hour. Try again in ${waitText(limit.retryAfterMs)}.`,
    429,
    retryAfterHeader(limit.retryAfterMs),
  );
}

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
