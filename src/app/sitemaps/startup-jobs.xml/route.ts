import { keptRead, loadStartupHub } from "@/features/jobs/lib/companies/public-pages-load";
import { startupJobsSitemap, urlsetXml, xmlResponse } from "@/lib/seo/job-sitemaps";

// A failed read throws, so Next keeps the last good sitemap and never lists fewer pages.
export const revalidate = 86400;

export async function GET(): Promise<Response> {
  return xmlResponse(urlsetXml(await startupJobsSitemap(keptRead(await loadStartupHub()))));
}
