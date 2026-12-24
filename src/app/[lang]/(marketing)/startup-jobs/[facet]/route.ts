import { startupFacetPage } from "@/lean/pages/startup-kept";
import { refusePageFlood } from "@/lib/limits/flood";

// Kept by the CDN, not ISR: each made-up name a bot tried was saved. A failed read is not kept.
const PAGE_CACHE = "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400";
const NOT_FOUND_CACHE = "public, max-age=3600, s-maxage=86400";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ lang: string; facet: string }> },
): Promise<Response> {
  const flood = await refusePageFlood(request);
  if (flood) return flood;
  const { lang, facet } = await params;
  const page = await startupFacetPage(lang, facet);
  const headers: Record<string, string> = {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": page.status === 200 ? PAGE_CACHE : NOT_FOUND_CACHE,
  };
  if (page.noindex) headers["X-Robots-Tag"] = "noindex";
  return new Response(page.html, { status: page.status, headers });
}
