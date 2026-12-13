import { builtAssets } from "@/lean/assets";
import { pricingPageFor } from "@/lean/pages/pricing";
import { billingOffer, creditOffered, trialOffered } from "@/lib/billing/intervals";
import { loadJobCounts } from "@/lib/job-feed/live-counts";

// The pricing page as lean HTML (src/lean/pages/pricing.tsx): no React flight and no hydration, one ISR entry per
// language (no .rsc or segment files). Kept a day: its job counts are the day's (live-counts.ts) and the rest is
// fixed per deploy. The ingest drops it with the jobs cache (the counts' tag). A failed count read shows the round
// counts every plan card falls back to (counts.ts), which are fine to keep a day. Route handlers get no layouts:
// pricingPageFor checks the language and publishing itself. The page's own script does the signed-in cards, the
// monthly/yearly switch and the promo line, so src/proxy.ts no longer runs here (next.config.ts serves English
// from /en and moves /en/pricing to /pricing; the shared lean script keeps a ?code= in its cookie).
export const dynamic = "force-static";
export const revalidate = 86400;

// None at build time: each language renders on its first visit, with the day's counts.
export function generateStaticParams(): { lang: string }[] {
  return [];
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ lang: string }> },
): Promise<Response> {
  const { lang } = await params;
  const page = await pricingPageFor(
    lang,
    async () => ({
      offer: billingOffer(),
      trial: trialOffered(),
      credit: creditOffered(),
      jobCounts: await loadJobCounts(),
    }),
    builtAssets(),
  );
  const headers: Record<string, string> = { "Content-Type": "text/html; charset=utf-8" };
  // A language that doesn't publish the page stays out of search (the page says so in its head too).
  if (page.status === 404) headers["X-Robots-Tag"] = "noindex";
  return new Response(page.html, { status: page.status, headers });
}
