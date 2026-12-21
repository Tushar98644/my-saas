import "server-only";
import { pageOf } from "@/app/api/applications/records";
import { MAX_DELETED_IDS_LISTED } from "@/app/api/resumes/backups";
import { ROUTES } from "@/components/site/routes";
import { hasProTools } from "@/config/plans";
import { getDb } from "@/db/client";
import { APPLICATION_LIMITS } from "@/features/applications/lib/schema";
import type { SessionUser } from "@/features/auth/lib/types";
import { workProfileOf } from "@/features/eligibility/lib/records";
import { toSavedPost } from "@/features/extension/lib/posts";
import { lockJobs, seesFullJobs } from "@/features/jobs/lib/feed/paywall";
import { listSavedJobs } from "@/features/jobs/lib/feed/records";
import { toWriting } from "@/features/letters/lib/records";
import { setupOf } from "@/features/onboarding/lib/records";
import type { ApiSeeds, NextApplications, ResumeVersions } from "@/lib/api/seeds";
import { log } from "@/lib/log";
import { listRows, type FrameRows, type ListRows } from "./account-rows";

// The pages that draw the applications and saved jobs as they open: up to 500 applications, so no other page
// carries them.
const LIST_PAGES: readonly string[] = [
  ROUTES.dashboard,
  ROUTES.dashboardResumes,
  ROUTES.dashboardJobs,
];

function versionsOf({ resumes, settings }: FrameRows): ResumeVersions {
  const deletedIds = Object.entries(settings?.deletedResumes ?? {})
    .sort(([a, at], [b, bt]) => bt - at || (a < b ? 1 : -1))
    .slice(0, MAX_DELETED_IDS_LISTED)
    .map(([id]) => id);
  return { resumes, deletedIds };
}

// Past one page of applications, the next one too, so the list is whole when the page hydrates.
function nextApplications({ applications }: ListRows): NextApplications | null {
  const { pageSize } = APPLICATION_LIMITS;
  const cursor = pageOf(applications, pageSize).nextCursor;
  if (!cursor) return null;
  return { cursor, page: { ok: true, ...pageOf(applications.slice(pageSize), pageSize) } };
}

async function savedJobsOf(user: SessionUser, { savedJobs }: ListRows) {
  const jobs = await listSavedJobs(await getDb(), user.id, savedJobs);
  return { ok: true, jobs: seesFullJobs(user) ? jobs : lockJobs(jobs) };
}

// Each answer is what its route would send (seeds.test.ts), or null when the browser should ask the route itself.
// Started, not awaited: the page streams out at once and the lists follow in the same response.
export function dashboardSeeds(
  user: SessionUser,
  path: string | null,
  frame: Promise<FrameRows | undefined>,
): ApiSeeds {
  const pathname = (path ?? "").split(/[?#]/, 1)[0] ?? "";
  const from = <Rows>(rows: Promise<Rows | undefined>, answer: (rows: Rows) => unknown) =>
    rows.then((found) => (found ? answer(found) : null)).catch(() => null);

  const seeds: ApiSeeds = {
    workProfile: from(frame, ({ settings }) => ({ ok: true, ...workProfileOf(settings) })),
    accountSetup: from(frame, ({ settings }) => ({ ok: true, setup: setupOf(settings) })),
    resumeVersions: from(frame, versionsOf),
  };
  const tracker = pathname === ROUTES.dashboardApplications;
  if (
    !tracker &&
    !LIST_PAGES.includes(pathname) &&
    !pathname.startsWith(`${ROUTES.dashboardApplications}/`)
  )
    return seeds;

  const saved = tracker || hasProTools(user.plan);
  const lists = listRows(user, { saved, tracker });
  lists.catch((error: unknown) => log.warn("dashboard.lists_failed", {}, error));
  seeds.applications = from(lists, ({ applications }) => ({
    ok: true,
    ...pageOf(applications, APPLICATION_LIMITS.pageSize),
  }));
  seeds.applicationsNext = from(lists, nextApplications);
  if (saved) seeds.savedJobs = from(lists, (rows) => savedJobsOf(user, rows));
  if (tracker) {
    seeds.writings = from(lists, ({ writings, letters }) => ({
      ok: true,
      writings: writings.map(toWriting),
      total: letters,
    }));
    seeds.savedPosts = from(lists, ({ savedPosts }) => ({
      ok: true,
      posts: savedPosts.map(toSavedPost),
    }));
  }
  return seeds;
}
