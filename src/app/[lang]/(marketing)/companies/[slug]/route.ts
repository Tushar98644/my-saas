import { builtAssets } from "@/lean/assets";
import { companyPageFor } from "@/lean/pages/company";
import { companyDetails } from "@/features/companies/lib/facts/read";
import { companyPage } from "@/features/jobs/lib/companies/company-page-read";
import { refusePageFlood } from "@/lib/limits/flood";

// Kept by the CDN, never ISR: ~24K addresses would each cost an ISR write after every deploy.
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
  if (page.noindex) headers["X-Robots-Tag"] = "noindex";
  return new Response(page.html, { status: page.status, headers });
}
