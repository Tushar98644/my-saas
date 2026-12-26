import { mePayload } from "@/app/api/me/payload";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { VerifyCodeSchema, type VerifyCodeResponse } from "@/lib/api/types";
import { sessionHintHeader } from "@/features/account/components/sign-in/session-hint";
import { AuthError, normalizeEmail, verifyLoginCode } from "@/features/auth/lib/codes";
import { rejectNonJson } from "@/features/auth/lib/route-guards";
import { accountOf } from "@/features/auth/lib/session";
import { clientNetwork, readJson } from "@/lib/http";
import { log } from "@/lib/log";
import { rateLimitsInTurn, retryAfterHeader, waitText } from "@/lib/limits/rate-limit";
import { HOUR_MS } from "@/lib/time";
import { withApiLocale } from "@/lib/api/localize";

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
    const refused = await rateLimitsInTurn([
      {
        key: `verify:ip:${clientNetwork(req)}`,
        max: VERIFY_PER_IP_PER_HOUR,
        windowMs: HOUR_MS,
      },
      { key: `verify:email:${address}`, max: VERIFY_PER_EMAIL_PER_HOUR, windowMs: HOUR_MS },
    ]);
    if (refused) {
      const { retryAfterMs } = refused.result;
      return fail(
        "rate_limited",
        `Too many tries. Try again in ${waitText(retryAfterMs)}.`,
        429,
        retryAfterHeader(retryAfterMs),
      );
    }
    const { user, billing } = accountOf(await verifyLoginCode(body.data.email, body.data.code));
    // What /api/me would say, so the form asks nothing more; if it fails the form asks as before.
    const me = await mePayload(user, billing).catch(() => undefined);
    const response: Omit<VerifyCodeResponse, "ok"> = { user, me };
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
