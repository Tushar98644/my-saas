import { desc, eq, sql } from "drizzle-orm";
import { FREE_JOB_MATCHES, hasProTools, MAX_APPLICATIONS_PER_USER } from "@/config/plans";
import { getDb, type Db } from "@/db/client";
import { applications, resumes } from "@/db/schema";
import { interviewRate, tally, type Tally } from "@/lib/applications/stats";
import { APPLICATION_STATUSES, type ApplicationStatus } from "@/lib/applications/status";
import type { SessionUser } from "@/lib/auth/types";
import { readWorkProfile } from "@/lib/eligibility/records";
import { lookingForOf } from "@/lib/job-feed/looking-for";
import { matchProfileOf } from "@/lib/job-feed/profile";
import { rankJobs } from "@/lib/job-feed/rank";
import { listSavedJobs } from "@/lib/job-feed/records";
import { DEFAULT_FILTERS } from "@/lib/job-feed/types";
import { lintResume } from "@/lib/lint/bullets";
import { log } from "@/lib/log";
import { defaultResume } from "@/lib/notifications/weekly-jobs";
import type { Resume } from "@/lib/resume/schema";
import { DAY_MS } from "@/lib/time";

// Ask Otto's read-only tools. Each one reads the signed-in account's own rows, by its id, and nothing else.

const RECENT_APPLICATIONS = 10;
const SAVED_SHOWN = 8;
const TITLES_SHOWN = 10;
const MATCHES_SHOWN = 5;

const day = (at: number) => new Date(at).toISOString().slice(0, 10);

export type ResumeFacts = {
  count: number;
  titles: string[];
  // The one the Jobs tab matches with: the newest that isn't a tailored copy.
  main: {
    title: string;
    lines: number;
    linesWithIssues: number;
    linesWithNumbers: number;
    seriousIssues: number;
    commonIssues: string[];
  } | null;
};

export type ApplicationFacts = {
  total: number;
  byStatus: Record<ApplicationStatus, number>;
  reached: Tally;
  interviewRatePercent: number | null;
  recent: { company: string; role: string; status: ApplicationStatus; applied: string }[];
};

export type SavedFacts = {
  count: number;
  recent: { title: string; company: string; location: string; remote: boolean; closed: boolean }[];
};

export type MatchFacts = {
  title: string;
  company: string;
  location: string;
  remote: boolean;
  match: string | null;
  skillsFound: string[];
  skillsMissing: string[];
}[];

export type AskFacts = {
  today: string;
  plan: SessionUser["plan"];
  resumes: ResumeFacts | null;
  applications: ApplicationFacts | null;
  savedJobs: SavedFacts | null;
  topMatches: MatchFacts | null;
};

export type AskContext = { facts: AskFacts; resume: Resume | null };

type ToolInput = { db: Db; user: SessionUser; now: number; resume: Resume | null };

async function resumeFacts({ db, user, resume }: ToolInput): Promise<ResumeFacts> {
  const rows = await db
    .select({ title: sql<string>`coalesce(${resumes.data} ->> 'title', '')` })
    .from(resumes)
    .where(eq(resumes.userId, user.id))
    .orderBy(desc(resumes.updatedAt));
  if (!resume)
    return {
      count: rows.length,
      titles: rows.slice(0, TITLES_SHOWN).map((row) => row.title),
      main: null,
    };
  const { byBullet, totals } = lintResume(resume);
  const issueCounts = new Map<string, number>();
  for (const issues of Object.values(byBullet)) {
    for (const issue of new Set(issues.map((item) => item.id))) {
      issueCounts.set(issue, (issueCounts.get(issue) ?? 0) + 1);
    }
  }
  const commonIssues = [...issueCounts]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 4)
    .map(([id, count]) => `${id} (${count} lines)`);
  return {
    count: rows.length,
    titles: rows.slice(0, TITLES_SHOWN).map((row) => row.title),
    main: {
      title: resume.title,
      lines: totals.bullets,
      linesWithIssues: totals.withIssues,
      linesWithNumbers: totals.withNumbers,
      seriousIssues: totals.highSeverity,
      commonIssues,
    },
  };
}

async function applicationFacts({ db, user }: ToolInput): Promise<ApplicationFacts> {
  const rows = await db
    .select({
      company: applications.company,
      role: applications.role,
      status: applications.status,
      stageReached: applications.stageReached,
      appliedAt: applications.appliedAt,
    })
    .from(applications)
    .where(eq(applications.userId, user.id))
    .orderBy(desc(applications.appliedAt), desc(applications.id))
    .limit(MAX_APPLICATIONS_PER_USER);
  const byStatus = Object.fromEntries(APPLICATION_STATUSES.map((status) => [status, 0])) as Record<
    ApplicationStatus,
    number
  >;
  for (const row of rows) byStatus[row.status] += 1;
  const reached = tally(rows);
  const rate = interviewRate(reached);
  return {
    total: rows.length,
    byStatus,
    reached,
    interviewRatePercent: rate.shown ? rate.percent : null,
    recent: rows.slice(0, RECENT_APPLICATIONS).map((row) => ({
      company: row.company,
      role: row.role,
      status: row.status,
      applied: day(row.appliedAt),
    })),
  };
}

async function savedFacts({ db, user }: ToolInput): Promise<SavedFacts> {
  const saved = await listSavedJobs(db, user.id);
  return {
    count: saved.length,
    recent: saved.slice(0, SAVED_SHOWN).map((job) => ({
      title: job.title,
      company: job.company,
      location: job.location,
      remote: job.remote,
      closed: job.closed,
    })),
  };
}

// The Jobs tab's own ranking, for the resume it matches with; Free sees its closest few, as there.
async function matchFacts({ db, user, now, resume }: ToolInput): Promise<MatchFacts> {
  if (!resume) return [];
  const profile = matchProfileOf(resume, Math.floor(now / DAY_MS) * DAY_MS);
  const free = !hasProTools(user.plan);
  const work = await readWorkProfile(user.id);
  const lookingFor = lookingForOf(profile, work.profile, work.lookingFor);
  const ranked = await rankJobs(db, {
    userId: user.id,
    view: "matches",
    profile,
    filters: { ...DEFAULT_FILTERS, remote: lookingFor.remote },
    page: 1,
    workProfile: free ? null : work.profile,
    lookingFor,
    deviceTimeZone: "",
    now,
    free,
    cache: false,
  });
  return ranked.jobs
    .filter((job) => !job.closed && !job.match.blocked)
    .slice(0, free ? Math.min(FREE_JOB_MATCHES, MATCHES_SHOWN) : MATCHES_SHOWN)
    .map((job) => ({
      title: job.title,
      company: job.company,
      location: job.location,
      remote: job.remote,
      match: job.match.label,
      skillsFound: job.match.found.slice(0, 6),
      skillsMissing: job.match.missing.slice(0, 6),
    }));
}

export const ASK_TOOLS = {
  resumes: resumeFacts,
  applications: applicationFacts,
  savedJobs: savedFacts,
  topMatches: matchFacts,
} as const;

// A tool that fails leaves its part out (null) rather than failing the question.
async function run<T>(name: string, tool: (input: ToolInput) => Promise<T>, input: ToolInput) {
  try {
    return await tool(input);
  } catch (error) {
    log.error("ask.tool_failed", error, { tool: name });
    return null;
  }
}

export async function gatherAskContext(user: SessionUser, now = Date.now()): Promise<AskContext> {
  const db = await getDb();
  const resume = await defaultResume(db, user.id).catch((error: unknown) => {
    log.error("ask.resume_failed", error);
    return null;
  });
  const input: ToolInput = { db, user, now, resume };
  // Two at a time at most: each read holds one of the pool's few connections.
  const [resumesPart, applicationsPart] = await Promise.all([
    run("resumes", ASK_TOOLS.resumes, input),
    run("applications", ASK_TOOLS.applications, input),
  ]);
  const [savedPart, matchesPart] = await Promise.all([
    run("savedJobs", ASK_TOOLS.savedJobs, input),
    run("topMatches", ASK_TOOLS.topMatches, input),
  ]);
  return {
    resume,
    facts: {
      today: day(now),
      plan: user.plan,
      resumes: resumesPart,
      applications: applicationsPart,
      savedJobs: savedPart,
      topMatches: matchesPart,
    },
  };
}
