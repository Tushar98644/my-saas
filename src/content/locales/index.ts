import type { Locale } from "@/i18n/config";
import { formatFor } from "@/i18n/intl";
import type { AtsTranslation } from "../ats";
import { COMPETITORS, type CompareFile, type Competitor, productsOf } from "../compare";
import { withWords } from "../words";

type Load<T> = Record<Exclude<Locale, "en">, () => Promise<{ default: T }>>;

// Every language has both (seo-pages.test.ts holds each to the English one); the message namespaces decide what is published.
const COMPARE: Load<CompareFile> = {
  es: () => import("@/data/compare/es.json"),
  "pt-BR": () => import("@/data/compare/pt-BR.json"),
  fr: () => import("@/data/compare/fr.json"),
  de: () => import("@/data/compare/de.json"),
};

const ATS: Load<AtsTranslation> = {
  es: () => import("@/data/ats/es.json"),
  "pt-BR": () => import("@/data/ats/pt-BR.json"),
  fr: () => import("@/data/ats/fr.json"),
  de: () => import("@/data/ats/de.json"),
};

export async function competitorsIn(locale: Locale): Promise<readonly Competitor[]> {
  if (locale === "en") return COMPETITORS;
  const translated = productsOf((await COMPARE[locale]()).default, formatFor(locale));
  // search is English wording: a translated page keeps its own language's title pattern.
  return COMPETITORS.map((english) =>
    withWords<Competitor>(
      { ...english, search: undefined },
      translated.find((product) => product.slug === english.slug),
    ),
  );
}

export async function atsTranslation(locale: Locale): Promise<AtsTranslation | undefined> {
  return locale === "en" ? undefined : (await ATS[locale]()).default;
}
