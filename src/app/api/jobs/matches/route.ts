import { bodyOf, userRoute } from "@/features/auth/lib/user-route";
import { hasProTools } from "@/config/plans";
import { getDb } from "@/db/client";
import { trackJobsViewed } from "@/lib/analytics/retention";
import { loadMessages } from "@/i18n/messages";
import { afterResponse, type Write } from "@/lib/api/after-response";
import { NO_STORE, ok } from "@/lib/api/respond";
import { readWorkProfile } from "@/features/eligibility/lib/records";
import { uiLocaleOf } from "@/i18n/request";
import { logImpressions, shownJobs } from "@/features/jobs/lib/feed/events";
import { freeMatchesLeft } from "@/features/jobs/lib/feed/free-matches";
import { jobLangsFor } from "@/features/jobs/lib/feed/job-langs";
import { pinsForJobs } from "@/features/jobs/lib/feed/map";
import { lockJobs } from "@/features/jobs/lib/feed/paywall";
import { readStoredCounts } from "@/features/jobs/lib/feed/match-index";
import { JOBS_PREFETCH_HEADER } from "@/features/jobs/lib/feed/prefetch-header";
import { profileHash, rankJobs } from "@/features/jobs/lib/feed/rank";
import { DEFAULT_FILTERS, type JobMatchesResponse } from "@/features/jobs/lib/feed/types";
import { JobMatchesRequestSchema } from "@/features/jobs/lib/feed/validation";
import { limitPerMinute } from "@/lib/api/limits";
import { log } from "@/lib/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PER_MINUTE = 60;

// The body holds skills, titles and years read in the browser, never the resume.
export const POST = userRoute(
  {
    signIn: "Sign in to see jobs that match your resume.",
    name: "jobs.match",
    failed: "Couldn't load jobs right now. Please try again.",
  },
  async (user, req: Request) => {
    const db = await getDb();
    const free = !hasProTools(user.plan);
    const limited = limitPerMinute(`jobs:user:${user.id}`, PER_MINUTE);
    if (limited) return limited;
    const data = await bodyOf(
      req,
      JobMatchesRequestSchema,
      "Those filters didn't work. Reset them and try again.",
    );
    const [work, counts] = await Promise.all([
      free ? null : readWorkProfile(user.id),
      readStoredCounts(db),
    ]);
    const now = Date.now();
    const lookingFor = data.lookingFor;
    const locale = uiLocaleOf(req);
    const copy = { words: await loadMessages(locale, "matchReasons"), locale };
    const writes: Write[] = [];
    // Free sees 5 cards a day: a job passed today still counts, so passing never shows more.
    const day = free ? freeMatchesLeft(db, user.id, data.deviceTimeZone, now) : null;
    // Read beside the ranking; a failure is thrown below, where it is waited for.
    day?.catch(() => undefined);
    const ranked = await rankJobs(db, {
      userId: user.id,
      view: free ? "matches" : data.view,
      profile: data.profile,
      filters: free ? { ...DEFAULT_FILTERS, remote: lookingFor?.remote ?? false } : data.filters,
      page: free ? 1 : data.page,
      workProfile: work?.profile ?? null,
      lookingFor,
      deviceTimeZone: data.deviceTimeZone,
      now,
      free,
      cache: true,
      counts,
      defer: (write) => writes.push(write),
      langs: jobLangsFor(lookingFor?.langs, locale),
      copy,
    });
    const { left, passedToday } = (await day) ?? { left: ranked.jobs.length, passedToday: 0 };
    const shown = ranked.jobs.slice(0, left);
    const ids =
      free || data.view === "matches"
        ? { requestId: crypto.randomUUID(), resumeHash: profileHash(data.profile) }
        : null;
    // A hover prefetch may never be shown: the Jobs tab logs it when it is (/api/jobs/events).
    if (ids && req.headers.get(JOBS_PREFETCH_HEADER) !== "1") {
      // The funnel's last step: matches the person was shown, the first page only.
      if (free || data.page === 1) {
        trackJobsViewed(user.id, { jobs: shown.length, locked: free });
      }
      const context = { userId: user.id, variant: ranked.variant, now, ...ids };
      writes.push(() =>
        logImpressions(db, context, shownJobs(shown)).catch((error: unknown) =>
          log.error("jobs.impressions_failed", error),
        ),
      );
    }
    const result: Omit<JobMatchesResponse, "ok"> = {
      ...ranked,
      // Free sees each job without its apply link (src/features/jobs/lib/feed/paywall.ts).
      jobs: free ? lockJobs(shown) : shown,
      ...(free ? { locked: true, pins: pinsForJobs(shown), passedToday } : {}),
      requestId: ids?.requestId ?? null,
      resumeHash: ids?.resumeHash ?? null,
    };
    await afterResponse(writes);
    return ok(result, { headers: NO_STORE });
  },
);
