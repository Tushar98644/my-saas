import { accountRoute, bodyIfFits, bodyOf } from "@/features/auth/lib/user-route";
import { hasProTools } from "@/config/plans";
import { getDb } from "@/db/client";
import { afterResponse, type Write } from "@/lib/api/after-response";
import { NO_STORE, ok } from "@/lib/api/respond";
import { settingsPart } from "@/features/account/lib/settings";
import type { AccountId } from "@/features/auth/lib/session";
import { uiLocaleOf } from "@/i18n/request";
import { answerMatches, askedTitles, matchesLimit } from "@/features/jobs/lib/match/answer";
import { dailyJobs, tooManyJobs } from "@/features/jobs/lib/match/daily-jobs";
import { rankingReads, savedViewReads, titleReads } from "@/features/jobs/lib/match/known";
import { JOBS_PREFETCH_HEADER } from "@/features/jobs/lib/match/prefetch-header";
import { JOB_PAGE_SIZE } from "@/features/jobs/lib/types";
import { JobMatchesRequestSchema } from "@/features/jobs/lib/read/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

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
      const titles = asked ? askedTitles(asked) : [];
      return (id: AccountId) => ({
        settings: settingsPart(id),
        ...(asked?.view === "saved" ? savedViewReads(id) : rankingReads(id)),
        ...titleReads(titles).parts,
      });
    },
  },
  async ({ user, rows }, req: Request) => {
    const limited = matchesLimit(user.id);
    if (limited) return limited;
    const data = await bodyOf(
      req,
      JobMatchesRequestSchema,
      "Those filters didn't work. Reset them and try again.",
    );
    const writes: Write[] = [];
    const { answer, sent } = await answerMatches(await getDb(), {
      user,
      rows,
      data,
      locale: uiLocaleOf(req),
      now: Date.now(),
      // A hover prefetch may never be shown: the Jobs tab logs it when it is (/api/jobs/events).
      shown: req.headers.get(JOBS_PREFETCH_HEADER) !== "1",
      defer: (write) => writes.push(write),
    });
    sent();
    await afterResponse(writes);
    return ok(answer, { headers: NO_STORE });
  },
);
