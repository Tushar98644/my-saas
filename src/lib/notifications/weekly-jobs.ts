import { and, asc, desc, eq, isNull, lte, notInArray, or, sql } from "drizzle-orm";
import { ROUTES } from "@/components/site/routes";
import { FREE_JOB_MATCHES, hasProTools, type PlanId } from "@/config/plans";
import { getDb, type Db, type Tx } from "@/db/client";
import { lockUser } from "@/db/locks";
import { applications, resumes, users, userSettings } from "@/db/schema";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import { formatFor } from "@/i18n/intl";
import { normalizeJobUrl } from "@/lib/applications/schema";
import type { CronContext, CronOutcome } from "@/lib/cron/run";
import { readWorkProfile } from "@/lib/eligibility/records";
import { listingIdOf } from "@/lib/job-feed/codes";
import { lookingForOf } from "@/lib/job-feed/looking-for";
import { readStoredCounts, type StoredCounts } from "@/lib/job-feed/match-index";
import { matchProfileOf } from "@/lib/job-feed/profile";
import { rankJobs } from "@/lib/job-feed/rank";
import { listingRows } from "@/lib/job-feed/records";
import { DEFAULT_FILTERS, type MatchedJob } from "@/lib/job-feed/types";
import { log } from "@/lib/log";
import type { Resume } from "@/lib/resume/schema";
import { ResumeSchema } from "@/lib/resume/validation";
import { DAY_MS, HOUR_MS } from "@/lib/time";
import { clip, NAME_CHARS } from "./follow-up";
import { emailLocale, emailMessages } from "./locale";
import { insertNotification } from "./records";
import { NOTIFICATION_LIMITS } from "./types";

// Once a week the bell says how many new matches the account's resume has, ranked the way the Jobs tab does them, among jobs posted in the past week.

export const WEEKLY_JOBS = {
  // A little under a week, so next week's run at about the same hour still counts.
  everyMs: 7 * DAY_MS - 6 * HOUR_MS,
  // An account with nothing new is looked at again the next day, never twice in one run.
  recheckMs: 20 * HOUR_MS,
  // The cron runs soon after the daily jobs read (05:40 UTC), so few jobs read since the last note were posted before this.
  postedWithinDays: 7,
  // Jobs named in the bell row; the count covers the rest.
  named: 2,
  usersPerBatch: 20,
  // About 37 ms an account, so 900 fits the 45 s budget; the deadline still stops a slow run.
  maxChecksPerRun: 900,
} as const;

type Due = { userId: string; plan: PlanId; notedAt: number | null; locale: Locale };

type Found = { fresh: number; names: string[]; free: boolean };

type Check = { kind: "found"; found: Found } | { kind: "no_resume" } | { kind: "nothing_new" };

function dueFor(now: number) {
  return and(
    or(isNull(userSettings.jobsNotedAt), lte(userSettings.jobsNotedAt, now - WEEKLY_JOBS.everyMs)),
    or(
      isNull(userSettings.jobsCheckedAt),
      lte(userSettings.jobsCheckedAt, now - WEEKLY_JOBS.recheckMs),
    ),
  );
}

const hasResume = sql`exists (select 1 from ${resumes} where ${resumes.userId} = ${users.id})`;

// The Jobs tab's default: the newest resume that isn't a tailored copy, else the newest.
export async function defaultResume(db: Db, userId: string): Promise<Resume | null> {
  const [pick] = await db
    .select({ id: resumes.id })
    .from(resumes)
    .where(eq(resumes.userId, userId))
    .orderBy(
      sql`coalesce(jsonb_typeof(${resumes.data} -> 'tailor') = 'object', false)`,
      desc(resumes.updatedAt),
    )
    .limit(1);
  if (!pick) return null;
  const [row] = await db
    .select({ data: resumes.data })
    .from(resumes)
    .where(and(eq(resumes.userId, userId), eq(resumes.id, pick.id)))
    .limit(1);
  const parsed = ResumeSchema.safeParse(row?.data);
  return parsed.success ? parsed.data : null;
}

// New means Otto first read it after the last note: a feed's post date can be older than the day it was read.
export async function firstSeenAfter(db: Db, ids: string[], since: number): Promise<Set<string>> {
  if (ids.length === 0) return new Set();
  const rows = await listingRows(
    db,
    ids.flatMap((id) => listingIdOf(id) ?? []),
  );
  return new Set(rows.filter((row) => row.firstSeenAt > since).map((row) => row.id));
}

// Jobs the account already logged an application for, by job or by link, as the Jobs tab marks them.
export async function appliedTo(db: Db, userId: string): Promise<(job: MatchedJob) => boolean> {
  const rows = await db
    .select({ jobId: applications.jobId, jobUrl: applications.jobUrl })
    .from(applications)
    .where(eq(applications.userId, userId));
  const ids = new Set(rows.map((row) => row.jobId).filter((id) => id !== null));
  const urls = new Set(rows.map((row) => normalizeJobUrl(row.jobUrl)).filter(Boolean));
  return (job) => ids.has(job.id) || urls.has(normalizeJobUrl(job.url));
}

export type NewMatches = {
  // New since `since`, not applied to, in rank order (Free: among its closest few).
  jobs: MatchedJob[];
  free: boolean;
  // Matches past Free's closest few, which only Pro shows; 0 on Pro.
  more: number;
};

// The Jobs tab's ranking among jobs posted in the past week, keeping those Otto first read after `since`; null without a resume. The bell note and the opt-in weekly email share it.
export async function rankNewMatches(
  db: Db,
  due: { userId: string; plan: PlanId },
  since: number,
  now: number,
  counts: StoredCounts | null,
): Promise<NewMatches | null> {
  const resume = await defaultResume(db, due.userId);
  if (!resume) return null;
  const profile = matchProfileOf(resume, Math.floor(now / DAY_MS) * DAY_MS);
  const work = await readWorkProfile(due.userId);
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
  // Free counts its closest few, as on the Jobs tab; nothing an earlier note counted comes again.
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

async function newMatchesFor(
  db: Db,
  due: Due,
  now: number,
  counts: StoredCounts | null,
): Promise<Check> {
  const found = await rankNewMatches(db, due, due.notedAt ?? 0, now, counts);
  if (!found) return { kind: "no_resume" };
  const { jobs: listed, free } = found;
  if (listed.length === 0) return { kind: "nothing_new" };
  const names = listed.slice(0, WEEKLY_JOBS.named).map((job) => jobName(job, due.locale));
  return { kind: "found", found: { fresh: listed.length, names, free } };
}

export function jobName(job: Pick<MatchedJob, "title" | "company">, locale: Locale): string {
  const title = clip(job.title, NAME_CHARS);
  const company = clip(job.company, NAME_CHARS);
  return company ? fmt(emailMessages(locale).jobs.job, { title, company }) : title;
}

export function matchesNotice(found: Found, locale: Locale): { title: string; body: string } {
  const t = emailMessages(locale).jobs;
  const format = formatFor(locale);
  const { fresh, names, free } = found;
  const more = fresh - names.length;
  const [first, second] = names;
  const listed =
    first === undefined
      ? ""
      : more > 0
        ? fmt(t.andMore, { names: names.join(", "), count: format.number(more) })
        : second === undefined
          ? fmt(t.single, { name: first })
          : fmt(t.pair, { first, second });
  return {
    title: format.plural(t.title, fresh),
    body: clip([listed, free ? t.free : ""].filter(Boolean).join(" "), NOTIFICATION_LIMITS.body),
  };
}

async function settingsRow(tx: Tx, userId: string) {
  const [row] = await tx
    .select({
      notedAt: userSettings.jobsNotedAt,
      checkedAt: userSettings.jobsCheckedAt,
    })
    .from(userSettings)
    .where(eq(userSettings.userId, userId))
    .limit(1);
  return row ?? null;
}

async function markChecked(userId: string, now: number): Promise<void> {
  const db = await getDb();
  await db
    .insert(userSettings)
    .values({ userId, jobsCheckedAt: now, updatedAt: now })
    .onConflictDoUpdate({ target: userSettings.userId, set: { jobsCheckedAt: now } });
}

// Stamped under the account's lock, and only while still due, so overlapping runs ring once.
async function claim(userId: string, found: Found, locale: Locale, now: number): Promise<boolean> {
  const db = await getDb();
  return db.transaction(async (tx) => {
    if (!(await lockUser(tx, userId))) return false;
    const row = await settingsRow(tx, userId);
    const due =
      !row ||
      ((row.notedAt === null || row.notedAt <= now - WEEKLY_JOBS.everyMs) &&
        (row.checkedAt === null || row.checkedAt <= now - WEEKLY_JOBS.recheckMs));
    if (!due) return false;
    await tx
      .insert(userSettings)
      .values({ userId, jobsNotedAt: now, jobsCheckedAt: now, updatedAt: now })
      .onConflictDoUpdate({
        target: userSettings.userId,
        set: { jobsNotedAt: now, jobsCheckedAt: now },
      });
    await insertNotification(
      tx,
      { userId, kind: "job_matches", ...matchesNotice(found, locale), link: ROUTES.dashboardJobs },
      now,
    );
    return true;
  });
}

export async function runWeeklyMatches({ now, deadline }: CronContext): Promise<CronOutcome> {
  const stats = { checked: 0, noResume: 0, nothingNew: 0, users: 0 };
  const db = await getDb();
  const counts = await readStoredCounts(db);
  const failed = new Set<string>();
  const skipped: string[] = [];
  let complete = false;

  while (stats.checked < WEEKLY_JOBS.maxChecksPerRun) {
    if (Date.now() >= deadline) break;
    const rows: Due[] = await db
      .select({
        userId: users.id,
        plan: users.plan,
        notedAt: userSettings.jobsNotedAt,
        locale: userSettings.locale,
      })
      .from(users)
      .leftJoin(userSettings, eq(userSettings.userId, users.id))
      .where(
        and(hasResume, dueFor(now), skipped.length > 0 ? notInArray(users.id, skipped) : undefined),
      )
      .orderBy(sql`coalesce(${userSettings.jobsCheckedAt}, 0)`, asc(users.id))
      .limit(WEEKLY_JOBS.usersPerBatch)
      .then((found) => found.map((row) => ({ ...row, locale: emailLocale(row.locale) })));
    if (rows.length === 0) {
      complete = true;
      break;
    }

    for (const due of rows) {
      if (Date.now() >= deadline || stats.checked >= WEEKLY_JOBS.maxChecksPerRun) break;
      try {
        stats.checked += 1;
        const check = await newMatchesFor(db, due, now, counts);
        if (check.kind !== "found") {
          await markChecked(due.userId, now);
          stats[check.kind === "no_resume" ? "noResume" : "nothingNew"] += 1;
          continue;
        }
        if (await claim(due.userId, check.found, due.locale, now)) stats.users += 1;
        else skipped.push(due.userId);
      } catch (error) {
        log.error("cron.job_matches.user_failed", error);
        failed.add("match");
        skipped.push(due.userId);
      }
    }
  }

  return { stats, complete, failed: [...failed] };
}
