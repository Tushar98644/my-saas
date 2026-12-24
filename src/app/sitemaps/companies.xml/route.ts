import { keptRead, loadCompanies } from "@/features/jobs/lib/companies/public-pages-load";
import { companiesSitemap, urlsetXml, xmlResponse } from "@/lib/seo/job-sitemaps";

// A failed read throws, so Next keeps the last good sitemap and never lists fewer pages.
export const revalidate = 86400;

export async function GET(): Promise<Response> {
  const read = keptRead(await loadCompanies());
  return xmlResponse(urlsetXml(await companiesSitemap(read?.companies ?? null, read?.builtAt)));
}
