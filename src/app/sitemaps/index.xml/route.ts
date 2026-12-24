import { sitemapIndexXml, today, xmlResponse } from "@/lib/seo/job-sitemaps";
import { sitemapUrls } from "@/lib/seo/sitemap";

export const revalidate = 86400;

export function GET(): Response {
  return xmlResponse(sitemapIndexXml(sitemapUrls(), today()));
}
