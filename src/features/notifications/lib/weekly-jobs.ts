import { desc, eq, sql } from "drizzle-orm";
import { FREE_JOB_MATCHES, hasProTools, type PlanId } from "@/config/plans";
import { type Db } from "@/db/client";
import { applications, resumes } from "@/db/schema";
import { part, selecting, together } from "@/db/together";
import { settingsPart } from "@/features/account/lib/settings";
import { normalizeJobUrl } from "@/features/applications/lib/schema";
import type { AccountId } from "@/features/auth/lib/session";
import { workProfileOf } from "@/features/eligibility/lib/records";
import { listingIdOf } from "@/features/jobs/lib/store/codes";
import { lookingForOf } from "@/features/jobs/lib/match/looking-for";
import { type StoredCounts } from "@/features/jobs/lib/match/match-index";
import { matchProfileOf } from "@/features/jobs/lib/match/profile";
import { rankJobs } from "@/features/jobs/lib/match/rank";
import { poolRows } from "@/features/jobs/lib/read/records";
import { DEFAULT_FILTERS, type MatchedJob } from "@/features/jobs/lib/types";
import type { Resume } from "@/features/resume/lib/schema";
import { ResumeSchema } from "@/features/resume/lib/validation";
import { DAY_MS } from "@/lib/time";

const WEEKLY_JOBS = {
  postedWithinDays: 7,
} as const;

export const defaultResumePart = (id: AccountId) =>
  part({ data: resumes.data }, (row) =>
    selecting
      .select(row)
      .from(resumes)
      .where(eq(resumes.userId, id))
      .orderBy(
        sql`coalesce(jsonb_typeof(${resumes.data} -> 'tailor') = 'object', false)`,
        desc(resumes.updatedAt),
      )
      .limit(1),
  );

export function defaultResumeOf(rows: readonly { data: unknown }[]): Resume | null {
  const parsed = ResumeSchema.safeParse(rows[0]?.data);
  return parsed.success ? parsed.data : null;
}

async function firstSeenAfter(db: Db, ids: string[], since: number): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const rows = await poolRows(
    db,
    ids.flatMap((id) => listingIdOf(id) ?? []),
  );
  return new Set(rows.filter((row) => row.firstSeenAt > since).map((row) => row.id));
}

async function appliedTo(db: Db, userId: string): Promise<(job: MatchedJob) => boolean> {
  const rows = await db
    .select({ jobId: applications.jobId, jobUrl: applications.jobUrl })
    .from(applications)
    .where(eq(applications.userId, userId));
  const ids = new Set(rows.map((row) => row.jobId).filter((id) => id !== null));
  const urls = new Set(rows.map((row) => normalizeJobUrl(row.jobUrl)).filter(Boolean));
  return (job) => ids.has(job.id) || urls.has(normalizeJobUrl(job.url));
}

export type NewMatches = {
  jobs: MatchedJob[];
  free: boolean;
  more: number;
};

export async function rankNewMatches(
  db: Db,
  due: { userId: string; plan: PlanId },
  since: number,
  now: number,
  counts: StoredCounts | null,
): Promise<NewMatches | null> {
  const rows = await together(db, {
    resume: defaultResumePart(due.userId),
    settings: settingsPart(due.userId),
  });
  const resume = defaultResumeOf(rows.resume);
  if (!resume) return null;
  const profile = matchProfileOf(resume, Math.floor(now / DAY_MS) * DAY_MS);
  const work = workProfileOf(rows.settings[0] ?? null);
  const free = !hasProTools(due.plan);
  const lookingFor = lookingForOf(profile, work.profile, work.lookingFor);
  const ranked = await rankJobs(db, {
    userId: due.userId,
    view: "matches",
    profile,
    filters: {
      ...DEFAULT_FILTERS,
      remote: lookingFor.remote,
      postedWithin: WEEKLY_JOBS.postedWithinDays,
    },
    page: 1,
    workProfile: free ? null : work.profile,
    lookingFor,
    deviceTimeZone: "",
    now,
    free,
    cache: false,
    counts,
  });
  const shown = (free ? ranked.jobs.slice(0, FREE_JOB_MATCHES) : ranked.jobs).filter(
    (job) => !job.closed && !job.match.blocked && !job.saved && /^https?:\/\//.test(job.url),
  );
  const [fresh, applied] = await Promise.all([
    firstSeenAfter(
      db,
      shown.map((job) => job.id),
      since,
    ),
    appliedTo(db, due.userId),
  ]);
  const jobs = shown.filter((job) => fresh.has(job.id) && !applied(job));
  const more = free ? Math.max(0, ranked.matching - FREE_JOB_MATCHES) : 0;
  return { jobs, free, more };
}
