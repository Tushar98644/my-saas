import { builtAssets } from "@/lean/assets";
import { startupFacetFor } from "@/lean/pages/startup-jobs";
import {
  facetKey,
  loadStartupHub,
  loadStartupSlice,
  loaded,
} from "@/features/jobs/lib/companies/public-pages-load";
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
  const page = await startupFacetFor(
    lang,
    facet,
    {
      hub: async () => loaded(await loadStartupHub()),
      slice: async (found) => loaded(await loadStartupSlice(facetKey(found))),
    },
    builtAssets(),
  );
  const headers: Record<string, string> = {
    "Content-Type": "text/html; charset=utf-8",
    "Cache-Control": page.status === 200 ? PAGE_CACHE : NOT_FOUND_CACHE,
  };
  if (page.noindex) headers["X-Robots-Tag"] = "noindex";
  return new Response(page.html, { status: page.status, headers });
}
