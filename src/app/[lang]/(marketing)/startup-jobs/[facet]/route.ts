import { builtAssets } from "@/lean/assets";
import { startupFacetFor } from "@/lean/pages/startup-jobs";
import {
  facetKey,
  loadStartupHub,
  loadStartupSlice,
  loaded,
} from "@/features/jobs/lib/companies/public-pages-load";
import { refusePageFlood } from "@/lib/limits/flood";

// One startup jobs facet (a role family, a city, remote, YC) as lean HTML (src/lean/pages/startup-jobs.tsx). Like the
// company pages, rendered on request and kept a day by the CDN, not by ISR: each made-up name a bot tried was saved. A
// failed read throws: the 500 is not kept, and the next visit reads again. An unknown facet is a 404, kept as long; a
// facet with no jobs is a page, but never indexed. Route handlers get no layouts: startupFacetFor checks the language
// and publishing.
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
  // An empty facet's page and a 404 stay out of search (the page says so in its head too).
  if (page.noindex) headers["X-Robots-Tag"] = "noindex";
  return new Response(page.html, { status: page.status, headers });
}
