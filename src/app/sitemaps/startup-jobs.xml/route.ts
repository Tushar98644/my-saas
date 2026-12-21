import { keptRead, loadStartupHub } from "@/features/jobs/lib/companies/public-pages-load";
import { startupJobsSitemap, urlsetXml, xmlResponse } from "@/lib/seo/job-sitemaps";

// Kept a day, like the pages it lists: their data changes once a day. A failed read throws, so Next keeps the
// last good sitemap and reads again on the next visit; it never lists fewer pages for a day. During `next build`
// a failed read lists the fixed pages only (keptRead), until the daily run drops the jobs cache.
export const revalidate = 86400;

export async function GET(): Promise<Response> {
  return xmlResponse(urlsetXml(await startupJobsSitemap(keptRead(await loadStartupHub()))));
}
