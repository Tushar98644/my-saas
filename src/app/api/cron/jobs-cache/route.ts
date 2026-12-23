import { runCronRoute } from "@/lib/cron/run";
import {
  dropJobsCache,
  JOBS_CACHE_TAG,
  LOGOS_CACHE_TAG,
} from "@/features/jobs/lib/companies/public-cache";
import { bucketName, jobFilesOn } from "@/features/jobs/lib/files/layout";
import { log } from "@/lib/log";
import { R2Client, r2ConfigFromEnv } from "@/lib/r2/client";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// The board's pages as finished files, written again with the new jobs (docs/light-pages.md "The day's pages"). The
// folder is the one this deployment's addresses point at (next.config.ts); none: the site serves these pages itself.
async function newDayPages(deadline: number): Promise<string[]> {
  const folder = process.env.DAY_FOLDER;
  if (!folder) return [];
  const config = r2ConfigFromEnv("static");
  if (!config) throw new Error("DAY_FOLDER is set: the R2_STATIC_ keys must be too.");
  const client = new R2Client(config);
  const { publishDayPages } = await import("@/lean/app/publish-day");
  if (jobFilesOn()) await (await import("@/features/jobs/lib/files/read")).askForNewest();
  return publishDayPages(
    (key, bytes, meta) => client.put(bucketName("public"), key, bytes, meta),
    folder,
    deadline,
    (address, error) => log.error("jobs_cache.day_page_failed", error, { address }),
  );
}

// ?only=logos: the company details run (company-details.yml), which brings new logos and no new jobs. ?only=pages: the
// daily run's second call, after the plain one: Next.js drops a cache only once the answer is out, so printing the pages in the
// same call could lose both.
export function POST(req: Request): Promise<Response> {
  return runCronRoute(req, "jobs-cache", async ({ deadline }) => {
    const only = new URL(req.url).searchParams.get("only");
    if (only === "pages") {
      const failed = await newDayPages(deadline);
      return { stats: {}, complete: failed.length === 0, failed };
    }
    const logosOnly = only === "logos";
    dropJobsCache(logosOnly ? LOGOS_CACHE_TAG : JOBS_CACHE_TAG);
    if (!logosOnly && jobFilesOn())
      await (await import("@/features/jobs/lib/files/read")).stampServed();
    return { stats: {}, complete: true, failed: [] };
  });
}
