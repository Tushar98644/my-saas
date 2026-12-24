import { plainPages } from "@generated/light/server.js";
import { ENABLED_LOCALES, localeSegment } from "@/i18n/config";
import { languagesOf, lightPage } from "@/lean/app/route";

export const dynamic = "force-static";
export const dynamicParams = false;

export async function generateStaticParams(): Promise<{ lang: string; page: string }[]> {
  const found = await Promise.all(
    Object.keys(plainPages).map(async (page) => {
      const languages = await languagesOf(`/${page}`);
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
