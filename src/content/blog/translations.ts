import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import type { BlogArticle } from "./types";

type Translated = Exclude<Locale, "en">;
type Load = () => Promise<readonly BlogArticle[]>;

// Holds no article words: src/i18n/publish.ts reads it on every page.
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

export function hasBlogIn(locale: Locale): boolean {
  return locale === DEFAULT_LOCALE || locale in LOADERS;
}

export async function translatedArticles(locale: Locale): Promise<readonly BlogArticle[]> {
  const load = locale === "en" ? undefined : LOADERS[locale];
  return load ? load() : [];
}

export function blogSlugOf(path: string): string | null {
  return /^\/blog\/([a-z0-9-]+)\/?(?:[?#]|$)/.exec(path)?.[1] ?? null;
}
