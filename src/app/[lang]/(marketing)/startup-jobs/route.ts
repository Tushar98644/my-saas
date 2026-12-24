import { builtAssets } from "@/lean/assets";
import { startupHubFor } from "@/lean/pages/startup-jobs";
import { publishedLocales } from "@/i18n/publish";
import { localeSegment } from "@/i18n/config";
import { keptRead, loadStartupHub } from "@/features/jobs/lib/companies/public-pages-load";
import { SEO_PATHS } from "@/content/paths";

// Kept a day. A failed read throws, so Next keeps the last good page and reads again.
export const dynamic = "force-static";
export const revalidate = 86400;

export async function generateStaticParams(): Promise<{ lang: string }[]> {
  return (await publishedLocales(SEO_PATHS.startupJobs)).map((locale) => ({
    lang: localeSegment(locale),
  }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ lang: string }> },
): Promise<Response> {
  const { lang } = await params;
  const page = await startupHubFor(lang, () => loadStartupHub().then(keptRead), builtAssets());
  const headers: Record<string, string> = { "Content-Type": "text/html; charset=utf-8" };
  if (page.noindex) headers["X-Robots-Tag"] = "noindex";
  return new Response(page.html, { status: page.status, headers });
}
