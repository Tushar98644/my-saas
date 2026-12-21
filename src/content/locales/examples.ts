import type { Locale } from "@/i18n/config";
import { contentLangOf } from "@/i18n/languages";
import { ROLE_EXAMPLES, type RoleExample } from "../examples";
import { translatedExample } from "../examples/localize";

type Load = () => Promise<{ default: unknown }>;

// One language loads at a time, also in the browser.
const EXAMPLES: Record<Exclude<Locale, "en">, Load> = {
  es: () => import("@/data/resume-examples/es.json"),
  "pt-BR": () => import("@/data/resume-examples/pt-BR.json"),
  fr: () => import("@/data/resume-examples/fr.json"),
  de: () => import("@/data/resume-examples/de.json"),
};

export async function examplesIn(locale: Locale): Promise<readonly RoleExample[]> {
  const lang = contentLangOf(locale);
  if (locale === "en" || !lang || lang === "en") return ROLE_EXAMPLES;
  const words = (await EXAMPLES[locale]()).default as Record<string, unknown>;
  return ROLE_EXAMPLES.map((example) => translatedExample(example, words[example.slug], lang));
}
