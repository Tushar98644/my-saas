import { localeSegment } from "@/i18n/config";
import { publishedLocales } from "@/i18n/publish";
import { builtAssets } from "@/lean/assets";
import { companiesHubFor } from "@/lean/pages/companies-hub";
import { keptRead, loadCompanies } from "@/lib/job-feed/public-pages-load";
import { SEO_PATHS } from "@/lib/seo-pages/paths";

// The companies hub as lean HTML (src/lean/pages/companies-hub.tsx), one ISR entry per address. Kept a day: its
// data changes once a day, and hourly rebuilds only cost CPU and invocations on the free plan. The ingest drops it
// with the jobs cache (public-cache.ts), and a failed read throws, so Next keeps the last good page and reads
// again on the next visit. During `next build` a failed read shows the empty list instead (keptRead), until the
// daily run drops the jobs cache. Route handlers get no layouts: companiesHubFor checks the language and publishing.
export const dynamic = "force-static";
export const revalidate = 86400;

// Each language that publishes the hub, rendered at build time as the App Router page was.
export async function generateStaticParams(): Promise<{ lang: string }[]> {
  return (await publishedLocales(SEO_PATHS.companies)).map((locale) => ({
    lang: localeSegment(locale),
  }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ lang: string }> },
): Promise<Response> {
  const { lang } = await params;
  const page = await companiesHubFor(lang, () => loadCompanies().then(keptRead), builtAssets());
  const headers: Record<string, string> = { "Content-Type": "text/html; charset=utf-8" };
  if (page.noindex) headers["X-Robots-Tag"] = "noindex";
  return new Response(page.html, { status: page.status, headers });
}
