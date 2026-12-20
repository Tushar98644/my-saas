import { JOB_SITEMAPS } from "./job-sitemaps";
import { absoluteUrl } from "./urls";

// The site's own pages, then the job and company pages, which change every day.
export function sitemapUrls(base?: string): string[] {
  return [
    "/sitemap.xml",
    JOB_SITEMAPS.startupJobs,
    JOB_SITEMAPS.companies,
    JOB_SITEMAPS.jobLists,
  ].map((path) => absoluteUrl(path, base));
}
