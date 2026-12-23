import { builtAssets } from "@/lean/assets";
import { systemCompaniesFor } from "@/lean/pages/company-directory";
import { systemCompanies } from "@/features/jobs/lib/companies/company-page-read";
import { refusePageFlood } from "@/lib/limits/flood";

// The companies that hire through one hiring system (Greenhouse, Workday...) as lean HTML
// (src/lean/pages/company-directory.tsx), linked from that system's ATS guide and from the companies hub. Rendered
// on request and kept by the CDN a day, never ISR: one light read (slug, name, jobs) per render, about 35 addresses
// (7 systems, 5 languages). A failed read throws: the 500 is not kept. A system with no list is a 404 without a read.
const PAGE_CACHE = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400";
const NOT_FOUND_CACHE = "public, max-age=3600, s-maxage=86400";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ lang: string; system: string }> },
): Promise<Response> {
  // A made-up query string misses the CDN's copy, so each such visit runs this.
  const flood = await refusePageFlood(request);
  if (flood) return flood;
  const { lang, system } = await params;
  const page = await systemCompaniesFor(lang, system, systemCompanies, builtAssets());
  const headers: Record<string, string> = {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": page.status === 200 ? PAGE_CACHE : NOT_FOUND_CACHE,
  };
  if (page.noindex) headers["X-Robots-Tag"] = "noindex";
  return new Response(page.html, { status: page.status, headers });
}
