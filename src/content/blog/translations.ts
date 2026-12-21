import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import type { BlogArticle } from "./types";

type Translated = Exclude<Locale, "en">;
type Load = () => Promise<readonly BlogArticle[]>;

// The languages with translated articles, one line each (docs/blog-translation.md): each loads its own file.
// A language publishes /<lang>/blog and an article under it only once it is here; this file holds no article words,
// so src/i18n/publish.ts can read it on every page without loading any.
export const BLOG_TRANSLATIONS = {
  es: () => read("es", import("@/data/blog/es.json")),
  fr: () => read("fr", import("@/data/blog/fr.json")),
  "pt-BR": () => read("pt-BR", import("@/data/blog/pt-BR.json")),
  de: () => read("de", import("@/data/blog/de.json")),
} as const satisfies Partial<Record<Translated, Load>>;

async function read(locale: Translated, file: Promise<{ default: unknown }>) {
  const { readArticles } = await import("./read");
  return readArticles((await file).default, locale);
}

const LOADERS: Partial<Record<Translated, Load>> = BLOG_TRANSLATIONS;

// True for English and every language with at least one translated article.
export function hasBlogIn(locale: Locale): boolean {
  return locale === DEFAULT_LOCALE || locale in LOADERS;
}

// A language's own translated articles, in no set order; none for English (its list is BLOG_ARTICLES) or a language
// without any.
export async function translatedArticles(locale: Locale): Promise<readonly BlogArticle[]> {
  const load = locale === "en" ? undefined : LOADERS[locale];
  return load ? load() : [];
}

// The article's slug from /blog/<slug> (no query, hash or trailing slash), or null for the index and anything else.
export function blogSlugOf(path: string): string | null {
  return /^\/blog\/([a-z0-9-]+)\/?(?:[?#]|$)/.exec(path)?.[1] ?? null;
}
