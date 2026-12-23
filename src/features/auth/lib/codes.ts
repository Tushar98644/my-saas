import { isAuthApiError, type AuthError as SupabaseAuthError } from "@supabase/supabase-js";
import { EMAIL_LIMITS } from "@/config/plans";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { checkedKey, humanCheck } from "@/features/human-check/lib/check";
import type { HumanCheck } from "@/lib/api/types";
import { turnstileConfig } from "@/lib/env";
import { clientNetwork } from "@/lib/http";
import { log, maskEmail } from "@/lib/log";
import { reportShut } from "@/lib/limits/ceiling";
import {
  giveBackOwn,
  giveBackRateLimit,
  rateLimitsInTurn,
  waitLong,
} from "@/lib/limits/rate-limit";
import {
  createSupabaseServerClient,
  type ServerSupabase,
} from "@/features/auth/lib/supabase/server";
import { DAY_MS, HOUR_MS } from "@/lib/time";
import { ensureUser, toSessionUser } from "@/features/auth/lib/users";
import { AUTH_LOCALE_KEY } from "./code-email";
import { DevCodeError, requestDevCode, verifyDevCode } from "./dev";
import { devAuthActive } from "./dev-mode";
import { normalizeEmail } from "./policy";
import { authErrorFields } from "./supabase-errors";
import type { SessionUser } from "./types";

// Per-address and per-IP limits stop the form mail-bombing an inbox or draining the SMTP quota.

export { normalizeEmail } from "./policy";

export type AuthErrorCode =
  "invalid_code" | "invalid_email" | "rate_limited" | "not_configured" | "email_send_failed";

export class AuthError extends Error {
  readonly code: AuthErrorCode;
  readonly retryAfterMs?: number;
  // Passing it gets the code sent.
  readonly check?: HumanCheck;

  constructor(code: AuthErrorCode, message: string, retryAfterMs?: number, check?: HumanCheck) {
    super(message);
    this.name = "AuthError";
    this.code = code;
    this.retryAfterMs = retryAfterMs;
    this.check = check;
  }
}

// Supabase's own floor between two codes for one address (Auth > Rate Limits), 60s by default.
const SUPABASE_RESEND_WAIT_MS = 60_000;

export const AUTH_MESSAGES = {
  not_configured: "Sign-in isn't set up yet. Please try again later.",
  invalid_code: "That code didn't work or has expired. Check the email or ask for a new one.",
  invalid_email: "Enter a valid email address.",
  email_send_failed: "We couldn't send the email. Try again in a minute.",
  wait: "Please wait a minute before asking for another code.",
  codes_used_up:
    "Email sign-in is full for today. Please continue with Google, or try again tomorrow.",
  check: "We need a quick check before we email a code. Try again, or continue with Google.",
} as const;

async function requireSupabase(): Promise<ServerSupabase> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) throw new AuthError("not_configured", AUTH_MESSAGES.not_configured);
  return supabase;
}

const SETUP_ERRORS: ReadonlySet<string> = new Set([
  "otp_disabled",
  "email_provider_disabled",
  "signup_disabled",
]);
const RATE_ERRORS: ReadonlySet<string> = new Set([
  "over_email_send_rate_limit",
  "over_request_rate_limit",
]);

function sendFailure(error: SupabaseAuthError): AuthError {
  if (error.status === 429 || RATE_ERRORS.has(error.code ?? "")) {
    return new AuthError("rate_limited", AUTH_MESSAGES.wait, SUPABASE_RESEND_WAIT_MS);
  }
  if (SETUP_ERRORS.has(error.code ?? "")) {
    log.error("auth.email_signin_disabled", error.code ?? "unknown", authErrorFields(error));
    return new AuthError("not_configured", AUTH_MESSAGES.not_configured);
  }
  if (error.code === "email_address_invalid" || error.code === "validation_failed") {
    return new AuthError("invalid_email", AUTH_MESSAGES.invalid_email);
  }
  log.warn("auth.code_send_failed", authErrorFields(error));
  return new AuthError("email_send_failed", AUTH_MESSAGES.email_send_failed);
}

// Never looks the address up, so the response is the same with or without an account. A new account's code email reads in `locale`.
export async function requestLoginCode(
  req: Request,
  email: string,
  locale: Locale = DEFAULT_LOCALE,
  now = Date.now(),
): Promise<{ devCode?: string }> {
  const address = normalizeEmail(email);
  const supabase = devAuthActive() ? null : await requireSupabase();
  // The network first: one already refused can't use up somebody else's email address.
  const own = [
    {
      key: `code:ip:day:${clientNetwork(req)}`,
      max: EMAIL_LIMITS.loginCodesPerNetworkPerDay,
      windowMs: DAY_MS,
    },
    { key: `code:email:${address}`, max: EMAIL_LIMITS.loginCodesPerHour, windowMs: HOUR_MS },
  ];
  // With the human check on, the day's codes past the first ones are for people who passed it.
  const { loginCodesPerDayTogether, loginCodesUnchecked } = EMAIL_LIMITS;
  const unchecked = turnstileConfig() ? loginCodesUnchecked : loginCodesPerDayTogether;
  const everyone = { key: "code:everyone", max: unchecked, windowMs: DAY_MS };
  // A development code sends no email.
  const refused = await rateLimitsInTurn(supabase ? [...own, everyone] : own, now);
  const most = loginCodesPerDayTogether - unchecked;
  const check =
    refused?.index === own.length
      ? await humanCheck(req, { action: "code", most, own, now })
      : "shut";
  if (typeof check === "object")
    throw new AuthError("rate_limited", AUTH_MESSAGES.check, undefined, check);
  if (refused && check !== "passed") {
    const { retryAfterMs } = refused.result;
    const by = (["ip", "email", "everyone"] as const)[refused.index];
    log.warn("auth.code_rate_limited", { limit: by });
    if (by === "everyone") reportShut("sign-in codes");
    // The same words to a member and a stranger, or they would say who has an account.
    if (by !== "email")
      throw new AuthError("rate_limited", AUTH_MESSAGES.codes_used_up, retryAfterMs);
    throw new AuthError(
      "rate_limited",
      `Too many codes requested. Try again in ${waitLong(retryAfterMs)}.`,
      retryAfterMs,
    );
  }

  if (!supabase) return { devCode: await requestDevCode(address, now) };
  // Supabase stores data only when this creates the account; English sends exactly what it always did.
  const data = locale === DEFAULT_LOCALE ? {} : { data: { [AUTH_LOCALE_KEY]: locale } };
  const { error } = await supabase.auth.signInWithOtp({
    email: address,
    options: { shouldCreateUser: true, ...data },
  });
  if (error) {
    const failure = sendFailure(error);
    // No email left, so it isn't one of the day's, nor one of the visitor's unless they gave a bad address or asked too
    // fast.
    const counted = check === "passed" ? checkedKey("code") : everyone.key;
    const theirs = failure.code === "invalid_email" || failure.code === "rate_limited";
    await Promise.all([
      giveBackRateLimit(counted, DAY_MS, now).catch(() => false),
      theirs || giveBackOwn(own, "failed", now),
    ]);
    throw failure;
  }
  log.info("auth.code_sent", { to: maskEmail(address) });
  return {};
}

export async function verifyLoginCode(
  email: string,
  code: string,
  now = Date.now(),
): Promise<SessionUser> {
  const address = normalizeEmail(email);
  if (devAuthActive()) {
    try {
      return await verifyDevCode(address, code, now);
    } catch (error) {
      if (error instanceof DevCodeError) throw new AuthError("invalid_code", error.message);
      throw error;
    }
  }
  const supabase = await requireSupabase();
  const { data, error } = await supabase.auth.verifyOtp({
    email: address,
    token: code,
    type: "email",
  });
  if (error) {
    if (error.status === 429)
      throw new AuthError("rate_limited", AUTH_MESSAGES.wait, SUPABASE_RESEND_WAIT_MS);
    // otp_expired covers both wrong and expired codes: Supabase doesn't say which.
    if (isAuthApiError(error) && error.status >= 400 && error.status < 500) {
      throw new AuthError("invalid_code", AUTH_MESSAGES.invalid_code);
    }
    throw new Error("Supabase couldn't check the code", { cause: error });
  }
  const user = data.user;
  if (!user?.email) throw new Error("verifyOtp succeeded without a user");
  return toSessionUser(await ensureUser({ id: user.id, email: user.email }, now));
}
