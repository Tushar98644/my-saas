import { builtAssets } from "@/lean/assets";
import { letterPageFor } from "@/lean/pages/company-directory";
import { companyLetter } from "@/features/jobs/lib/companies/company-page-read";
import { refusePageFlood } from "@/lib/limits/flood";

// One letter of the A to Z company directory as lean HTML (src/lean/pages/company-directory.tsx), so every company
// page is reachable by links, not only the sitemap. Like the company pages, rendered on request and kept by the
// CDN, never ISR (no ISR write): one light read (slug, name, jobs) per render, about 135 addresses (27 letters, 5
// languages), each rendered about once a day. The rows change once a day, so a day's cache is enough. A failed
// read throws: the 500 is not kept. An unknown letter is a 404 without a read, kept a day.
const PAGE_CACHE = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400";
const NOT_FOUND_CACHE = "public, max-age=3600, s-maxage=86400";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ lang: string; letter: string }> },
): Promise<Response> {
  // A made-up query string misses the CDN's copy, so each such visit runs this.
  const flood = await refusePageFlood(request);
  if (flood) return flood;
  const { lang, letter } = await params;
  const page = await letterPageFor(lang, letter, companyLetter, builtAssets());
  const headers: Record<string, string> = {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": page.status === 200 ? PAGE_CACHE : NOT_FOUND_CACHE,
  };
  if (page.noindex) headers["X-Robots-Tag"] = "noindex";
  return new Response(page.html, { status: page.status, headers });
}
