import { localeSegment } from "@/i18n/config";
import { publishedLocales } from "@/i18n/publish";
import { builtAssets } from "@/lean/assets";
import { HIRING_SIGNALS_PATH, hiringSignalsFor } from "@/lean/pages/hiring-signals";
import { loadHiringExamples } from "./examples";

// Route handlers get no layouts: hiringSignalsFor checks the language and publishing.
export const dynamic = "force-static";
export const revalidate = 86400;

export async function generateStaticParams(): Promise<{ lang: string }[]> {
  return (await publishedLocales(HIRING_SIGNALS_PATH)).map((locale) => ({
    lang: localeSegment(locale),
  }));
}

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ lang: string }> },
): Promise<Response> {
  const { lang } = await params;
  const page = await hiringSignalsFor(lang, loadHiringExamples, builtAssets());
  const headers: Record<string, string> = { "Content-Type": "text/html; charset=utf-8" };
  if (page.noindex) headers["X-Robots-Tag"] = "noindex";
  return new Response(page.html, { status: page.status, headers });
}
