import { FREE_TOOLS, type FreeTool, type ToolLimit } from "@/config/plans";
import type { Parts } from "@/db/together";
import { humanCheck, needsCheck } from "@/features/human-check/lib/check";
import { fail, NO_STORE } from "@/lib/api/respond";
import { clientNetwork } from "@/lib/http";
import { log } from "@/lib/log";
import { burstLimit } from "@/lib/limits/burst-limit";
import { memberId, reportHigh, reportShut } from "@/lib/limits/ceiling";
import { TOO_BUSY, tooBusy, tooFast } from "@/lib/limits/flood";
import {
  limitName,
  limitsBeside,
  rateLimitForPlan,
  retryAfterHeader,
  waitLong,
  waitText,
  type RateLimitResult,
} from "@/lib/limits/rate-limit";
import { DAY_MS, MINUTE_MS } from "@/lib/time";

// While the database can't count, this server does, and lets less through.
const OUTAGE_PER_MINUTE = 5;

// Rows wanted from the statement that counts the call, handed to `found` when it could be run.
export type ReadBeside = { parts: Parts; found: (rows: Record<string, unknown[]>) => void };

// Counts one use of a free tool (FREE_TOOLS in config/plans.ts) and answers past its limits; null lets it through. An
// account is counted by itself, so nobody on the same connection uses up its day. Anybody else by the network, before
// everybody's total, so that one address can't use that up; past that total a human check lets a person go on.
export async function limitTool(
  req: Request,
  tool: FreeTool,
  { limits = FREE_TOOLS[tool], tooMany = usedUp, beside }: ToolLimitOptions = {},
): Promise<Response | null> {
  const network = clientNetwork(req);
  const member = await memberId(network);
  const reads = beside?.parts ?? {};
  const now = Date.now();
  const own = { key: `${tool}:ip:${network}`, max: limits.signedOut, windowMs: DAY_MS };
  let refused: { by: "account" | "ip" | "everyone"; result: RateLimitResult } | null;
  try {
    if (member !== null) {
      const { result, rows } = await rateLimitForPlan(tool, member, limits, DAY_MS, { reads, now });
      beside?.found(rows);
      refused = result.allowed ? null : { by: "account", result };
    } else {
      const { rows, refused: hit } = await limitsBeside(
        [own, { key: `${tool}:everyone`, max: limits.together, windowMs: DAY_MS }],
        reads,
        now,
      );
      beside?.found(rows);
      const all: { count: number }[] | undefined = (rows as Record<string, { count: number }[]>)[
        limitName(1)
      ];
      reportHigh(tool, all?.[0]?.count ?? 0, limits.together);
      refused = hit && { by: hit.index === 1 ? "everyone" : "ip", result: hit.result };
    }
  } catch (error) {
    // The key holds the IP address, so only the error goes to the log.
    log.warn("tool.rate_limit_unavailable", { tool }, error);
    const result = burstLimit(`${tool}:outage:${member ?? network}`, OUTAGE_PER_MINUTE, MINUTE_MS);
    return result.allowed ? null : tooFast(result.retryAfterMs);
  }
  if (!refused) return null;
  const { by, result } = refused;
  log.info("tool.rate_limited", { tool, by });
  if (by !== "everyone") return tooMany(result.retryAfterMs, by === "ip");
  reportShut(tool);
  const most = 2 * limits.together;
  const check = await humanCheck(req, { action: tool, most, own: [own], now });
  if (check === "passed") return null;
  return check === "shut" ? tooBusy(result.retryAfterMs) : needsCheck(check, TOO_BUSY);
}

type ToolLimitOptions = {
  limits?: ToolLimit;
  tooMany?: (retryAfterMs: number, signedOut: boolean) => Response;
  beside?: ReadBeside;
};

export function usedUp(retryAfterMs: number, signedOut: boolean): Response {
  const wait = waitLong(retryAfterMs);
  return fail(
    "rate_limited",
    signedOut
      ? `That's all for today without an account. Sign in for free to go on, or try again in ${wait}.`
      : `That's all for today. Try again in ${wait}.`,
    429,
    { ...NO_STORE, ...retryAfterHeader(retryAfterMs) },
  );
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
