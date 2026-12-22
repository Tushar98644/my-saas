import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { VerifyCodeSchema, type VerifyCodeResponse } from "@/lib/api/types";
import { sessionHintHeader } from "@/features/account/components/sign-in/session-hint";
import { AuthError, normalizeEmail, verifyLoginCode } from "@/features/auth/lib/codes";
import { rejectNonJson } from "@/features/auth/lib/route-guards";
import { clientIp, ipBucket, readJson } from "@/lib/http";
import { log } from "@/lib/log";
import { rateLimitsAtOnce, retryAfterHeader, waitText } from "@/lib/limits/rate-limit";
import { HOUR_MS } from "@/lib/time";
import { withApiLocale } from "@/lib/api/localize";

export const runtime = "nodejs";

// Supabase doesn't lock a code after wrong tries, so these limits do (per IP and per address).
const VERIFY_PER_IP_PER_HOUR = 30;
const VERIFY_PER_EMAIL_PER_HOUR = 10;

export const POST = withApiLocale(async function POST(req: Request): Promise<Response> {
  const notJson = rejectNonJson(req);
  if (notJson) return notJson;
  const body = await readJson(req, VerifyCodeSchema);
  if (!body.ok) return fail("bad_request", "Enter the 6-digit code from the email.", 400);

  try {
    const address = normalizeEmail(body.data.email);
    const limits = await rateLimitsAtOnce([
      {
        key: `verify:ip:${ipBucket(clientIp(req))}`,
        max: VERIFY_PER_IP_PER_HOUR,
        windowMs: HOUR_MS,
      },
      { key: `verify:email:${address}`, max: VERIFY_PER_EMAIL_PER_HOUR, windowMs: HOUR_MS },
    ]);
    if (limits.some((limit) => !limit.allowed)) {
      const retryAfterMs = Math.max(...limits.map((limit) => limit.retryAfterMs));
      return fail(
        "rate_limited",
        `Too many tries. Try again in ${waitText(retryAfterMs)}.`,
        429,
        retryAfterHeader(retryAfterMs),
      );
    }
    const user = await verifyLoginCode(body.data.email, body.data.code);
    const response: Omit<VerifyCodeResponse, "ok"> = { user };
    // The next page shows the person at once, even when this one closes before it reads the answer (session-hint.ts).
    return ok(response, { headers: { ...NO_STORE, "Set-Cookie": sessionHintHeader(user.id) } });
  } catch (error) {
    if (error instanceof AuthError) {
      log.info("auth.code_rejected", { reason: error.code });
      if (error.code === "not_configured") return fail("auth_unavailable", error.message, 503);
      if (error.code === "rate_limited") {
        return fail(
          "rate_limited",
          error.message,
          429,
          retryAfterHeader(error.retryAfterMs ?? 60_000),
        );
      }
      return fail("bad_request", error.message, 400);
    }
    log.error("auth.verify_failed", error);
    return fail("server_error", "Something went wrong. Please try again.", 500);
  }
});
