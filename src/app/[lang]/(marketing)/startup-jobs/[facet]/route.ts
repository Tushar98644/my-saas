import { builtAssets } from "@/lean/assets";
import { startupFacetFor } from "@/lean/pages/startup-jobs";
import {
  facetKey,
  loadStartupHub,
  loadStartupSlice,
  loaded,
} from "@/features/jobs/lib/companies/public-pages-load";

// One startup jobs facet (a role family, a city, remote, YC) as lean HTML (src/lean/pages/startup-jobs.tsx), one
// ISR entry per address. Kept a day. The ingest drops it with the jobs cache (public-cache.ts), and a failed read
// throws, so Next keeps the last good page and reads again on the next visit. Rebuilt hourly, crawlers ran a
// function on 9 of 10 visits (13K in 12 hours). An unknown facet is a 404, kept as long; a facet with no jobs is
// a page, but never indexed. Route handlers get no layouts: startupFacetFor checks the language and publishing.
export const dynamic = "force-static";
export const revalidate = 86400;

// None at build time: each facet renders on its first visit (ISR), as the App Router page did.
export function generateStaticParams(): { lang: string; facet: string }[] {
  return [];
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ lang: string; facet: string }> },
): Promise<Response> {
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
  const headers: Record<string, string> = { "Content-Type": "text/html; charset=utf-8" };
  // An empty facet's page and a 404 stay out of search (the page says so in its head too).
  if (page.noindex) headers["X-Robots-Tag"] = "noindex";
  return new Response(page.html, { status: page.status, headers });
}
