import { getDb } from "@/db/client";
import { loadMessages } from "@/i18n/messages";
import { limitNetworkThenDevice } from "@/lib/api/limits";
import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { rejectCrossSite, rejectNonJson } from "@/features/auth/lib/route-guards";
import { readJson } from "@/lib/http";
import { uiLocaleOf } from "@/i18n/request";
import { GUEST_JOBS_LIMITS, guestJobs } from "@/features/jobs/lib/feed/guest";
import { jobLangsFor } from "@/features/jobs/lib/feed/job-langs";
import type { GuestJobsResponse } from "@/features/jobs/lib/feed/types";
import { GuestJobsRequestSchema } from "@/features/jobs/lib/feed/validation";
import { lockJobs } from "@/features/jobs/lib/feed/paywall";
import { log } from "@/lib/log";
import { retryAfterHeader, waitText } from "@/lib/limits/rate-limit";
import { HOUR_MS } from "@/lib/time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Signed out, right after an upload: the body holds skills, titles, years and a country read in the browser, never the resume.
export const POST = withApiLocale(async function POST(req: Request): Promise<Response> {
  const blocked = rejectCrossSite(req) ?? rejectNonJson(req);
  if (blocked) return blocked;
  try {
    const hit = await limitNetworkThenDevice(req, {
      key: "guest-jobs",
      logAs: "jobs.guest",
      ip: GUEST_JOBS_LIMITS.perIpPerHour,
      device: GUEST_JOBS_LIMITS.perDevicePerHour,
      windowMs: HOUR_MS,
    });
    if (hit) {
      log.info("jobs.guest_rate_limited", { scope: hit.scope });
      return fail(
        "rate_limited",
        `That's a lot at once. Try again in ${waitText(hit.result.retryAfterMs)}.`,
        429,
        { ...NO_STORE, ...retryAfterHeader(hit.result.retryAfterMs) },
      );
    }
    const body = await readJson(req, GuestJobsRequestSchema);
    if (!body.ok) {
      log.info("jobs.guest_bad_request", { reason: body.message });
      return fail("bad_request", "That request isn't valid.", 400, NO_STORE);
    }
    const locale = uiLocaleOf(req);
    const db = await getDb();
    const result = await guestJobs(db, {
      profile: body.data.profile,
      place: body.data.place,
      deviceTimeZone: body.data.deviceTimeZone,
      now: Date.now(),
      langs: jobLangsFor(null, locale),
      copy: { words: await loadMessages(locale, "matchReasons"), locale },
    });
    log.info("jobs.guest_shown", { jobs: result.jobs.length, widened: result.widened });
    // Signed out: no apply links (src/features/jobs/lib/feed/paywall.ts).
    const response: Omit<GuestJobsResponse, "ok"> = { ...result, jobs: lockJobs(result.jobs) };
    return ok(response, { headers: NO_STORE });
  } catch (error) {
    log.error("jobs.guest_failed", error);
    return fail("server_error", "Couldn't load jobs right now. Please try again.", 500, NO_STORE);
  }
});
