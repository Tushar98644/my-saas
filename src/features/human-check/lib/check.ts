import { ownHosts } from "@/features/auth/lib/route-guards";
import { uiLocaleOf } from "@/i18n/request";
import { loadMessages } from "@/i18n/messages";
import { HUMAN_HEADER } from "@/lib/api/request-id";
import { NO_STORE } from "@/lib/api/respond";
import type { ApiErrorBody, HumanCheck } from "@/lib/api/types";
import { appUrl, turnstileConfig } from "@/lib/env";
import { log } from "@/lib/log";
import { burstAllowed, burstSpent } from "@/lib/limits/burst-limit";
import { giveBackOwn, rateLimit, type Limit } from "@/lib/limits/rate-limit";
import { DAY_MS, HOUR_MS } from "@/lib/time";

// Once everybody's total for the day is used up, by a bot as a rule, a visitor who passes Cloudflare Turnstile goes on
// (docs/setup.md 10d). Without its two keys the total refuses.

const SITEVERIFY = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const VERIFY_MS = 3_000;
const MAX_TOKEN_CHARS = 2_048;

type Door = {
  action: string;
  // How many may pass in a day, everybody together: a bot that solves the check still comes to an end.
  most: number;
  // The visitor's own limits, which have counted this call.
  own: readonly Limit[];
  now: number;
};

export const checkedKey = (action: string) => `${action}:checked`;

// Called only past the total. "shut": refuse, as without a check. Else what to ask the visitor (needsCheck).
export async function humanCheck(
  req: Request,
  { action, most, own, now }: Door,
): Promise<"passed" | "shut" | HumanCheck> {
  const keys = turnstileConfig();
  const spent = `human-check:spent:${action}`;
  if (!keys || burstSpent(spent, 1, DAY_MS, now)) return "shut";
  const token = req.headers.get(HUMAN_HEADER);
  const proven = token ? await isProven(req, token, action, keys.secret) : false;
  if (proven === null) return "shut";
  if (!proven) {
    // The same call comes again with the proof and is counted then.
    await giveBackOwn(own, "asked", now);
    const { humanCheck: words } = await loadMessages(uiLocaleOf(req), "api");
    return { siteKey: keys.siteKey, action, words };
  }
  const passed = await rateLimit(checkedKey(action), most, DAY_MS, now).catch(() => null);
  if (passed?.allowed) {
    log.info("human_check.passed", { action });
    return "passed";
  }
  if (passed) burstAllowed(spent, 1, DAY_MS, now);
  return "shut";
}

export const needsCheck = (check: HumanCheck, message: string): Response =>
  Response.json(
    {
      ok: false,
      error: { code: "human_check", message, reason: "busy", check },
    } satisfies ApiErrorBody,
    { status: 429, headers: NO_STORE },
  );

type Verified = {
  success?: boolean;
  hostname?: string;
  action?: string;
  "error-codes"?: string[];
};

// null: Cloudflare couldn't say.
async function isProven(
  req: Request,
  token: string,
  action: string,
  secret: string,
): Promise<boolean | null> {
  if (token.length > MAX_TOKEN_CHARS) return false;
  let answer: Verified;
  try {
    const res = await fetch(SITEVERIFY, {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(VERIFY_MS),
    });
    answer = (await res.json()) as Verified;
  } catch (error) {
    log.warn("human_check.unreachable", { action }, error);
    return null;
  }
  const errors = answer["error-codes"] ?? [];
  if (errors.includes("internal-error")) return null;
  if (errors.includes("invalid-input-secret")) {
    if (burstAllowed("human-check:bad-secret", 1, HOUR_MS))
      log.error("human_check.bad_secret", new Error("TURNSTILE_SECRET_KEY isn't valid"));
    return null;
  }
  if (answer.success !== true) return false;
  // Cloudflare's test keys, for trying this on localhost, name neither the tool nor our site.
  if (answer.hostname === "example.com" && new URL(appUrl()).hostname === "localhost") return true;
  return answer.action === action && ownHosts(req).has(answer.hostname ?? "");
}
