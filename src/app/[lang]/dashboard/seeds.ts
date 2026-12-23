import "server-only";
import { pageOf } from "@/app/api/applications/records";
import { threadOf } from "@/app/api/applications/thread";
import { MAX_DELETED_IDS_LISTED } from "@/app/api/resumes/backups";
import { getDb } from "@/db/client";
import { APPLICATION_LIMITS } from "@/features/applications/lib/schema";
import type { SessionUser } from "@/features/auth/lib/types";
import { workProfileOf } from "@/features/eligibility/lib/records";
import { postsOf } from "@/features/extension/lib/posts";
import { lockJobs, seesFullJobs } from "@/features/jobs/lib/match/paywall";
import { listSavedJobs } from "@/features/jobs/lib/read/records";
import { emailConfigured, mailPostalAddress } from "@/features/notifications/lib/email";
import { updatesOf } from "@/features/notifications/lib/updates";
import { toWriting } from "@/features/letters/lib/records";
import { setupOf } from "@/features/onboarding/lib/records";
import { ResumeSchema } from "@/features/resume/lib/validation";
import type { OlderCopy } from "@/features/resume/lib/sync/api-types";
import type { NextApplications, ResumeVersions, SeedKey } from "@/lib/api/seeds";
import { log } from "@/lib/log";
import type { StartRows } from "./account-rows";

function versionsOf({ resumes, settings: [settings] }: StartRows): ResumeVersions {
  const deletedIds = Object.entries(settings?.deletedResumes ?? {})
    .sort(([a, at], [b, bt]) => bt - at || (a < b ? 1 : -1))
    .slice(0, MAX_DELETED_IDS_LISTED)
    .map(([id]) => id);
  return {
    // A body that can't be read is left out, as POST /api/resumes leaves it.
    resumes: resumes.flatMap(({ kind, id, updatedAt, data }) => {
      if (kind === "older") return [{ id, updatedAt, older: data as OlderCopy }];
      if (kind !== "resume") return [{ id, updatedAt }];
      const { data: resume } = ResumeSchema.safeParse(data);
      if (!resume) log.warn("resumes.invalid_row", { resumeId: id });
      return resume ? [{ id, updatedAt, resume }] : [];
    }),
    deletedIds,
  };
}

// Past one page of applications, the next one too, so the list is whole when the page hydrates.
function nextApplications({ applications }: StartRows): NextApplications | null {
  const { pageSize } = APPLICATION_LIMITS;
  const cursor = pageOf(applications, pageSize).nextCursor;
  if (!cursor) return null;
  return { cursor, page: { ok: true, ...pageOf(applications.slice(pageSize), pageSize) } };
}

async function savedJobsOf(user: SessionUser, { savedJobs }: StartRows) {
  const jobs = await listSavedJobs(await getDb(), user.id, savedJobs);
  return { ok: true, jobs: seesFullJobs(user) ? jobs : lockJobs(jobs) };
}

const noAnswer = (event: string) => (error: unknown) => {
  log.warn(event, {}, error);
  return null;
};

// POST /api/start: every list at once, so moving between the app's pages asks for nothing. Each answer is what its
// route would send (seeds.test.ts), or null when the browser should ask the route itself.
export async function startSeeds(
  user: SessionUser,
  rows: StartRows,
  withLink: boolean,
): Promise<Record<Exclude<SeedKey, "me" | `later${string}`>, unknown>> {
  const [settings = null] = rows.settings;
  const [link] = rows.extension;
  const [choice] = rows.emailChoice;
  const { applications, writings } = rows;
  const [savedJobs, thread] = await Promise.all([
    savedJobsOf(user, rows).catch(noAnswer("dashboard.saved_jobs_failed")),
    threadOf(rows, withLink).catch(noAnswer("dashboard.thread_failed")),
  ]);
  return {
    workProfile: { ok: true, ...workProfileOf(settings) },
    accountSetup: { ok: true, setup: setupOf(settings) },
    resumeVersions: versionsOf(rows),
    extension: {
      ok: true,
      connection:
        link && Number(link.browsers) > 0
          ? {
              connectedAt: Number(link.connectedAt),
              lastUsedAt: Number(link.lastUsedAt),
              browsers: Number(link.browsers),
            }
          : null,
    },
    emailUpdates: choice
      ? {
          ok: true,
          ...updatesOf(choice, Date.now()),
          emailAvailable: emailConfigured() && mailPostalAddress() !== null,
        }
      : null,
    applications: { ok: true, ...pageOf(applications, APPLICATION_LIMITS.pageSize) },
    applicationsNext: nextApplications(rows),
    savedJobs,
    writings: { ok: true, writings: writings.map(toWriting), total: writings[0]?.total ?? 0 },
    savedPosts: { ok: true, posts: postsOf(rows) },
    applicationThread: thread && { ok: true, thread },
  };
}
