import { JOB_SITEMAPS } from "./job-sitemaps";
import { absoluteUrl } from "./urls";

export function sitemapUrls(base?: string): string[] {
  return [
    "/sitemap.xml",
    JOB_SITEMAPS.startupJobs,
    JOB_SITEMAPS.companies,
    JOB_SITEMAPS.jobLists,
    JOB_SITEMAPS.visaSponsors,
  ].map((path) => absoluteUrl(path, base));
}
