import "server-only";
import { GET as readApplications } from "@/app/api/applications/route";
import { GET as readSavedJobs } from "@/app/api/jobs/saved/route";
import { GET as readSavedPosts } from "@/app/api/saved-posts/route";
import { GET as readWorkProfile } from "@/app/api/profile/route";
import { listBackupVersions } from "@/app/api/resumes/backups";
import { GET as readAccountSetup } from "@/app/api/setup/route";
import { GET as readWritings } from "@/app/api/writings/route";
import { ROUTES } from "@/components/site/routes";
import { hasProTools } from "@/config/plans";
import type { ApiSeeds, NextApplications, SeedKey } from "@/lib/api/seeds";
import type { ApplicationsResponse } from "@/lib/api/types";
import type { SessionUser } from "@/lib/auth/types";

// Each key but the second page of applications, which follows the first (nextApplications).
type ReadKey = Exclude<SeedKey, "applicationsNext">;
type RouteKey = Exclude<ReadKey, "resumeVersions">;

// The routes' own handlers, so a seed is exactly what the browser would have been sent.
const ROUTE_READS: Record<RouteKey, () => Promise<Response>> = {
  workProfile: () => readWorkProfile(),
  accountSetup: () => readAccountSetup(),
  applications: () => readApplications(new Request("http://localhost/api/applications")),
  savedJobs: () => readSavedJobs(),
  writings: () => readWritings(),
  savedPosts: () => readSavedPosts(),
};

// The shell's reads (setup defaults, resume list) and the other pages' small ones (see warmSharedReads).
function everyPage(user: SessionUser): ReadKey[] {
  const shell: ReadKey[] = ["workProfile", "accountSetup", "resumeVersions"];
  return hasProTools(user.plan) ? [...shell, "savedJobs"] : shell;
}

// Up to 500 applications and 200 whole letters: only the pages that draw them as they open carry them.
const APPLICATION_PAGES: readonly string[] = [
  ROUTES.dashboard,
  ROUTES.dashboardResumes,
  ROUTES.dashboardJobs,
];

function largeReads(pathname: string): ReadKey[] {
  const drawsApplications =
    APPLICATION_PAGES.includes(pathname) ||
    pathname === ROUTES.dashboardApplications ||
    pathname.startsWith(`${ROUTES.dashboardApplications}/`);
  return drawsApplications ? ["applications"] : [];
}

// What each page asks for as it opens on any plan (see the requests in components/dashboard/prefetch.ts).
function pageReads(pathname: string): ReadKey[] {
  return pathname === ROUTES.dashboardApplications ? ["savedJobs", "writings", "savedPosts"] : [];
}

async function routeAnswer(key: RouteKey): Promise<unknown> {
  try {
    const res = await ROUTE_READS[key]();
    return res.ok ? ((await res.json()) as unknown) : null;
  } catch {
    return null;
  }
}

function seedFor(key: ReadKey, user: SessionUser): Promise<unknown> {
  if (key === "resumeVersions") return listBackupVersions(user.id).catch(() => null);
  return routeAnswer(key);
}

// Past one page of applications, the next one too, so the list is whole when the page hydrates.
async function nextApplications(first: Promise<unknown>): Promise<NextApplications | null> {
  const page = (await first) as ApplicationsResponse | null;
  const cursor = page?.nextCursor;
  if (!cursor) return null;
  try {
    const res = await readApplications(
      new Request(`http://localhost/api/applications?cursor=${encodeURIComponent(cursor)}`),
    );
    return res.ok ? { cursor, page: (await res.json()) as ApplicationsResponse } : null;
  } catch {
    return null;
  }
}

// Started, not awaited: the page streams out at once and each answer follows in the same response.
export function dashboardSeeds(user: SessionUser, path: string | null): ApiSeeds {
  const pathname = (path ?? "").split(/[?#]/, 1)[0] ?? "";
  const seeds: ApiSeeds = {};
  const keys = [...everyPage(user), ...largeReads(pathname), ...pageReads(pathname)];
  for (const key of new Set(keys)) {
    seeds[key] = seedFor(key, user);
  }
  if (seeds.applications) seeds.applicationsNext = nextApplications(seeds.applications);
  return seeds;
}
