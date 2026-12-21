import { runCronRoute } from "@/lib/cron/run";
import { dropJobsCache } from "@/features/jobs/lib/companies/public-cache";
import { jobFilesOn } from "@/features/jobs/lib/files/layout";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export function POST(req: Request): Promise<Response> {
  return runCronRoute(req, "jobs-cache", async () => {
    dropJobsCache();
    if (jobFilesOn()) await (await import("@/features/jobs/lib/files/read")).stampServed();
    return { stats: {}, complete: true, failed: [] };
  });
}
