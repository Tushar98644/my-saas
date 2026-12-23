import type { z } from "zod";
import { accountRoute, bodyIfFits, bodyOf } from "@/features/auth/lib/user-route";
import { hasProTools } from "@/config/plans";
import { getDb } from "@/db/client";
import { trackJobsViewed } from "@/lib/analytics/retention";
import { loadMessages } from "@/i18n/messages";
import { afterResponse, type Write } from "@/lib/api/after-response";
import { NO_STORE, ok } from "@/lib/api/respond";
import { settingsPart } from "@/features/account/lib/settings";
import type { AccountId } from "@/features/auth/lib/session";
import { workProfileOf } from "@/features/eligibility/lib/records";
import { uiLocaleOf } from "@/i18n/request";
import { dailyJobs, tooManyJobs } from "@/features/jobs/lib/match/daily-jobs";
import { freeMatchesLeft } from "@/features/jobs/lib/match/free-matches";
import { jobLangsFor } from "@/features/jobs/lib/match/job-langs";
import { rankingReads, savedViewReads, titleReads } from "@/features/jobs/lib/match/known";
import { pinsForJobs } from "@/features/jobs/lib/match/map";
import { lockJobs } from "@/features/jobs/lib/match/paywall";
import { readStoredCounts } from "@/features/jobs/lib/match/match-index";
import { JOBS_PREFETCH_HEADER } from "@/features/jobs/lib/match/prefetch-header";
import { profileHash, rankJobs } from "@/features/jobs/lib/match/rank";
import { personTitles } from "@/features/jobs/lib/match/semantic";
import { DEFAULT_FILTERS, JOB_PAGE_SIZE, type JobMatchesResponse } from "@/features/jobs/lib/types";
import { JobMatchesRequestSchema } from "@/features/jobs/lib/read/validation";
import { limitPerMinute } from "@/lib/api/limits";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const PER_MINUTE = 30;
// With fewer matches than this, the answer says how many the same search finds anywhere.
const WIDER_BELOW = 200;

const titlesOf = (data: z.output<typeof JobMatchesRequestSchema> | null): string[] =>
  data ? personTitles({ title: data.lookingFor?.title ?? "" }, data.profile) : [];

// The body holds skills, titles and years read in the browser, never the resume.
export const POST = accountRoute(
  {
    signIn: "Sign in to see jobs that match your resume.",
    name: "jobs.match",
    failed: "Couldn't load jobs right now. Please try again.",
    // Free gets a few cards a day and no links; a person's own saved jobs are theirs.
    counted: hasProTools,
    limit: async (req: Request) =>
      (await bodyIfFits(req, JobMatchesRequestSchema))?.view === "saved"
        ? null
        : dailyJobs("links", JOB_PAGE_SIZE),
    tooMany: tooManyJobs,
    readsFor: async (req: Request) => {
      const asked = await bodyIfFits(req, JobMatchesRequestSchema);
      const titles = titlesOf(asked);
      return (id: AccountId) => ({
        settings: settingsPart(id),
        ...(asked?.view === "saved" ? savedViewReads(id) : rankingReads(id)),
        ...titleReads(titles).parts,
      });
    },
  },
  async ({ user, rows }, req: Request) => {
    const db = await getDb();
    const free = !hasProTools(user.plan);
    const limited = limitPerMinute(`jobs:user:${user.id}`, PER_MINUTE);
    if (limited) return limited;
    const data = await bodyOf(
      req,
      JobMatchesRequestSchema,
      "Those filters didn't work. Reset them and try again.",
    );
    const now = Date.now();
    const view = free ? "matches" : data.view;
    titleReads(titlesOf(data)).note(rows.titles);
    const counts = await readStoredCounts(db);
    const lookingFor = data.lookingFor;
    const locale = uiLocaleOf(req);
    const copy = { words: await loadMessages(locale, "matchReasons"), locale };
    const writes: Write[] = [];
    // Free sees 5 cards a day: a job passed today still counts, so passing never shows more.
    const day = free ? freeMatchesLeft(rows.passes, data.deviceTimeZone, now) : null;
    const ids =
      view === "matches"
        ? { requestId: crypto.randomUUID(), resumeHash: profileHash(data.profile) }
        : null;
    // A hover prefetch may never be shown: the Jobs tab logs it when it is (/api/jobs/events).
    const seen = ids && req.headers.get(JOBS_PREFETCH_HEADER) !== "1" ? ids : null;
    const ranking = {
      userId: user.id,
      view,
      profile: data.profile,
      filters: free ? { ...DEFAULT_FILTERS, remote: lookingFor?.remote ?? false } : data.filters,
      page: free ? 1 : data.page,
      workProfile: free ? null : workProfileOf(rows.settings[0] ?? null).profile,
      lookingFor,
      deviceTimeZone: data.deviceTimeZone,
      now,
      free,
      cache: true,
      counts,
      known: rows,
      defer: (write: Write) => writes.push(write),
      langs: jobLangsFor(lookingFor?.langs, locale),
      copy,
    };
    const ranked = await rankJobs(db, {
      ...ranking,
      ...(seen && { log: { ...seen, limit: day?.left ?? JOB_PAGE_SIZE } }),
    });
    const few = !free && view === "matches" && ranked.matching < WIDER_BELOW && lookingFor;
    const wider =
      few && few.place !== "anywhere"
        ? await rankJobs(db, {
            ...ranking,
            lookingFor: { ...few, place: "anywhere" },
            countOnly: true,
            // Keeping it would cost a statement.
            cache: false,
          })
        : null;
    const shown = ranked.jobs.slice(0, day?.left);
    // The funnel's last step: matches the person was shown, the first page only.
    if (seen && (free || data.page === 1)) {
      trackJobsViewed(user.id, { jobs: shown.length, locked: free });
    }
    const result: Omit<JobMatchesResponse, "ok"> = {
      ...ranked,
      // Free sees each job without its apply link (src/features/jobs/lib/match/paywall.ts).
      jobs: free ? lockJobs(shown) : shown,
      ...(free
        ? { locked: true, pins: pinsForJobs(shown), passedToday: day?.passedToday ?? 0 }
        : {}),
      ...(wider ? { anywhere: wider.matching } : {}),
      requestId: ids?.requestId ?? null,
      resumeHash: ids?.resumeHash ?? null,
    };
    await afterResponse(writes);
    return ok(result, { headers: NO_STORE });
  },
);
