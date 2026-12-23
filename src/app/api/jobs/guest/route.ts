import { getDb } from "@/db/client";
import { loadMessages } from "@/i18n/messages";
import { limitTool } from "@/lib/api/limits";
import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { rejectCrossSite, rejectNonJson } from "@/features/auth/lib/route-guards";
import { readJson } from "@/lib/http";
import { uiLocaleOf } from "@/i18n/request";
import { guestJobs } from "@/features/jobs/lib/match/guest";
import { jobLangsFor } from "@/features/jobs/lib/match/job-langs";
import type { GuestJobsResponse } from "@/features/jobs/lib/types";
import { GuestJobsRequestSchema } from "@/features/jobs/lib/read/validation";
import { lockJobs } from "@/features/jobs/lib/match/paywall";
import { log } from "@/lib/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

// Signed out, right after an upload: the body holds skills, titles, years and a country read in the browser, never the resume.
export const POST = withApiLocale(async function POST(req: Request): Promise<Response> {
  const blocked = rejectCrossSite(req) ?? rejectNonJson(req);
  if (blocked) return blocked;
  try {
    const limited = await limitTool(req, "guest-jobs");
    if (limited) return limited;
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
    // Signed out: no apply links (src/features/jobs/lib/match/paywall.ts).
    const response: Omit<GuestJobsResponse, "ok"> = { ...result, jobs: lockJobs(result.jobs) };
    return ok(response, { headers: NO_STORE });
  } catch (error) {
    log.error("jobs.guest_failed", error);
    return fail("server_error", "Couldn't load jobs right now. Please try again.", 500, NO_STORE);
  }
});
