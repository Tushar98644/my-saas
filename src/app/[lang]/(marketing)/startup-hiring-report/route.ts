import { localeSegment } from "@/i18n/config";
import { publishedLocales } from "@/i18n/publish";
import { builtAssets } from "@/lean/assets";
import { hiringReportFor } from "@/lean/pages/hiring-report";
import {
  keptRead,
  loadHiringReport,
  loadStartupHub,
} from "@/features/jobs/lib/companies/public-pages-load";
import { SEO_PATHS } from "@/content/paths";

// The startup hiring report as lean HTML (src/lean/pages/hiring-report.tsx), one ISR entry per address. Kept a day:
// its data changes once a day, and hourly rebuilds only cost CPU and invocations on the free plan. The ingest drops
// it with the jobs cache (public-cache.ts), and a failed read throws, so Next keeps the last good page and reads
// again on the next visit. During `next build` a failed read shows the empty state instead (keptRead), until the
// daily run drops the jobs cache. English only until the hiringReport namespace is translated (src/i18n/pages.ts);
// elsewhere it is a 404. Route handlers get no layouts: hiringReportFor checks the language and publishing.
export const dynamic = "force-static";
export const revalidate = 86400;

// Each language that publishes the report, rendered at build time as the App Router page was.
export async function generateStaticParams(): Promise<{ lang: string }[]> {
  return (await publishedLocales(SEO_PATHS.hiringReport)).map((locale) => ({
    lang: localeSegment(locale),
  }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ lang: string }> },
): Promise<Response> {
  const { lang } = await params;
  const page = await hiringReportFor(
    lang,
    {
      report: () => loadHiringReport().then(keptRead),
      hub: () => loadStartupHub().then(keptRead),
    },
    builtAssets(),
  );
  const headers: Record<string, string> = { "Content-Type": "text/html; charset=utf-8" };
  if (page.noindex) headers["X-Robots-Tag"] = "noindex";
  return new Response(page.html, { status: page.status, headers });
}
