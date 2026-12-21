import { fail, ok } from "@/lib/api/respond";
import { FeedbackRequestSchema, type EmptyOk } from "@/lib/api/types";
import { rejectCrossSite, rejectNonJson } from "@/features/auth/lib/route-guards";
import { signedIn, type AccountLimit } from "@/features/auth/lib/session";
import { saveFeedback } from "@/features/feedback/lib/records";
import { clientIp, getDeviceId, readJson } from "@/lib/http";
import { log } from "@/lib/log";
import { rateLimitsInTurn, retryAfterHeader, waitText } from "@/lib/limits/rate-limit";
import { DAY_MS, HOUR_MS } from "@/lib/time";
import { withApiLocale } from "@/lib/api/localize";

export const runtime = "nodejs";

const LIMITED_BY = ["device", "ip", "user"] as const;
const USER_LIMIT: AccountLimit = { key: "feedback:user:", max: 20, windowMs: DAY_MS };

export const POST = withApiLocale(async function POST(req: Request): Promise<Response> {
  const blocked = rejectCrossSite(req) ?? rejectNonJson(req);
  if (blocked) return blocked;
  try {
    const body = await readJson(req, FeedbackRequestSchema);
    if (!body.ok) {
      log.info("feedback.bad_request", { reason: body.message });
      return fail(
        "bad_request",
        "Write a few words, up to 2,000 characters, and send it again.",
        400,
      );
    }
    const everyones = [
      { key: `feedback:device:${await getDeviceId()}`, max: 10, windowMs: HOUR_MS, whole: true },
      { key: `feedback:ip:${clientIp(req)}`, max: 30, windowMs: DAY_MS, whole: true },
    ];
    const account = await signedInOrAnonymous([...everyones, USER_LIMIT]);
    const refused = account ? account.refused : await rateLimitsInTurn(everyones);
    if (refused) {
      log.info("feedback.rate_limited", { by: LIMITED_BY[refused.index] });
      return fail(
        "rate_limited",
        `That's a lot of notes at once. Try again in ${waitText(refused.result.retryAfterMs)}.`,
        429,
        retryAfterHeader(refused.result.retryAfterMs),
      );
    }
    await saveFeedback(body.data, account?.user.id ?? null);
    log.info("feedback.saved", { kind: body.data.kind, signedIn: Boolean(account) });
    return ok({} satisfies Omit<EmptyOk, "ok">);
  } catch (error) {
    log.error("feedback.failed", error);
    return fail("server_error", "Couldn't send that. Please try again.", 500);
  }
});

async function signedInOrAnonymous(limits: AccountLimit[]) {
  try {
    return await signedIn({ limits: async () => limits });
  } catch {
    return null;
  }
}
