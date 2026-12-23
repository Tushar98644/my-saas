// The route handler of a light page (docs/light-pages.md): `route.ts` beside each view.tsx under src/app/[lang].
import { print } from "@generated/light/server.js";
import { DEFAULT_LOCALE, isEnabledLocale, localeFromSegment, localeSegment } from "@/i18n/config";
import { publishedLocales } from "@/i18n/publish";
import { builtAssets } from "@/lean/assets";
import { renderNotFound } from "@/lean/pages/not-found";
import type { Host } from "./context";
import { keptHeaders } from "./kept";

type Params = Record<string, string>;
type Context = { params: Promise<Params> };

// `name` is the view's folder under src/app/[lang]; `host` reads what the page shows from the database.
export function lightPage(name: string, host: Host = {}) {
  return async function GET(_request: Request, { params: given }: Context): Promise<Response> {
    const params = await given;
    const html = await print(name, { params, path: addressOf(name, params), host });
    const headers = { "Content-Type": "text/html; charset=utf-8" };
    if (html !== null)
      return new Response(html, { headers: { ...headers, ...keptHeaders(name, process.env) } });
    const locale = localeFromSegment(params.lang ?? "");
    const missing = await renderNotFound(
      isEnabledLocale(locale) ? locale : DEFAULT_LOCALE,
      "/",
      builtAssets(),
    );
    return new Response(missing, {
      status: 404,
      headers: { ...headers, "X-Robots-Tag": "noindex" },
    });
  };
}

// The address people see for it: folder groups are left out, and English has no prefix.
function addressOf(name: string, params: Params): string {
  const rest = name
    .split("/")
    .filter((part) => part !== "." && !part.startsWith("("))
    .map((part) =>
      part.startsWith("[") ? encodeURIComponent(params[part.slice(1, -1)] ?? "") : part,
    );
  const lang = params.lang === localeSegment(DEFAULT_LOCALE) ? [] : [params.lang];
  return `/${[...lang, ...rest].join("/")}`;
}

// The languages a page is printed in at build time.
export async function languagesOf(path: string): Promise<{ lang: string }[]> {
  return (await publishedLocales(path)).map((locale) => ({ lang: localeSegment(locale) }));
}
