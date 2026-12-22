import { runCronRoute } from "@/lib/cron/run";
import {
  dropJobsCache,
  JOBS_CACHE_TAG,
  LOGOS_CACHE_TAG,
} from "@/features/jobs/lib/companies/public-cache";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// ?only=logos: the company details run (company-details.yml), which brings new logos and no new jobs.
export function POST(req: Request): Promise<Response> {
  return runCronRoute(req, "jobs-cache", async () => {
    const logosOnly = new URL(req.url).searchParams.get("only") === "logos";
    dropJobsCache(logosOnly ? LOGOS_CACHE_TAG : JOBS_CACHE_TAG);
    if (!logosOnly && jobFilesOn())
      await (await import("@/features/jobs/lib/files/read")).stampServed();
    return { stats: {}, complete: true, failed: [] };
  });
}
