import { plainPages } from "@generated/light/server.js";
import { ENABLED_LOCALES, localeSegment } from "@/i18n/config";
import { languagesOf, lightPage } from "@/lean/app/route";

// Every light page one folder deep that needs no data (docs/light-pages.md): pricing, the tools, the legal pages. The
// ones with data, or folders of their own, have a route.ts beside their view.tsx.

export const dynamic = "force-static";
export const dynamicParams = false;

export async function generateStaticParams(): Promise<{ lang: string; page: string }[]> {
  const found = await Promise.all(
    Object.keys(plainPages).map(async (page) => {
      const languages = await languagesOf(`/${page}`);
      // The account page and the board's company page are no search results: they are in every language.
      const all = ENABLED_LOCALES.map((locale) => ({ lang: localeSegment(locale) }));
      return (languages.length > 0 ? languages : all).map(({ lang }) => ({ lang, page }));
    }),
  );
  return found.flat();
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ lang: string; page: string }> },
): Promise<Response> {
  const { lang, page } = await params;
  const name = plainPages[page];
  if (!name) return new Response(null, { status: 404 });
  return lightPage(name)(request, { params: Promise.resolve({ lang }) });
}
