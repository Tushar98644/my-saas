import { builtAssets } from "@/lean/assets";
import { companyPageFor } from "@/lean/pages/company";
import { companyDetails } from "@/features/companies/lib/facts/read";
import { companyPage } from "@/features/jobs/lib/companies/company-page-read";
import { refusePageFlood } from "@/lib/limits/flood";

// A company page as lean HTML (src/lean/pages/company.tsx): no React flight and no hydration. Rendered on request
// and kept by the CDN, not by ISR: ~24K addresses (5 languages) each wrote an ISR entry on its first visit after
// every deploy, 97% of the team's ISR writes (5K writes in 12 hours on 2026-12-14, 109K of the Hobby plan's 200K
// in two days), while a render costs ~24 ms of CPU. The CDN keeps a page 3 days and serves it stale for a day more
// while it renders again; a CDN-kept page costs no ISR write. The daily run rebuilds the rows on GitHub's runner,
// so a page shows new rows within 3 days. A failed read throws: the 500 is not kept, and the next visit reads
// again. A company with no row yet is read through the jobs cache, which keeps it a day. An unknown company is a
// 404, kept a day. Route handlers get no layouts: companyPageFor checks the language and publishing itself.
const PAGE_CACHE = "public, max-age=3600, s-maxage=259200, stale-while-revalidate=86400";
const NOT_FOUND_CACHE = "public, max-age=3600, s-maxage=86400";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ lang: string; slug: string }> },
): Promise<Response> {
  // A made-up query string misses the CDN's copy, so each such visit runs this.
  const flood = await refusePageFlood(request);
  if (flood) return flood;
  const { lang, slug } = await params;
  const page = await companyPageFor(
    lang,
    slug,
    companyPage,
    builtAssets(),
    async (company) => (await companyDetails(company)).founders.length,
  );
  const headers: Record<string, string> = {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": page.status === 200 ? PAGE_CACHE : NOT_FOUND_CACHE,
  };
  // An empty company's page and a 404 stay out of search (the page says so in its head too).
  if (page.noindex) headers["X-Robots-Tag"] = "noindex";
  return new Response(page.html, { status: page.status, headers });
}
