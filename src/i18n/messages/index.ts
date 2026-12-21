import "server-only";
import type { Locale } from "../config";
import type { Translation } from "../types";
import * as en from "./en";

export type Messages = typeof en;
export type Namespace = keyof Messages;
export type Translations = { readonly [N in Namespace]?: Translation<Messages[N]> };

export const NAMESPACES = Object.keys(en) as Namespace[];

type Words = Promise<{ default: unknown }>;

// A language is three files: the pages' namespaces, and the two that also load on their own, the applications dialog's
// (application-dialog-anywhere.tsx) and the emails' (features/notifications/lib/locale.ts).
const TRANSLATIONS: Record<
  Exclude<Locale, "en">,
  () => [pages: Words, dialog: Words, emails: Words]
> = {
  es: () => [
    import("@/data/texts/es/pages.json"),
    import("@/data/texts/es/applications.json"),
    import("@/data/texts/es/emails.json"),
  ],
  "pt-BR": () => [
    import("@/data/texts/pt-BR/pages.json"),
    import("@/data/texts/pt-BR/applications.json"),
    import("@/data/texts/pt-BR/emails.json"),
  ],
  fr: () => [
    import("@/data/texts/fr/pages.json"),
    import("@/data/texts/fr/applications.json"),
    import("@/data/texts/fr/emails.json"),
  ],
  de: () => [
    import("@/data/texts/de/pages.json"),
    import("@/data/texts/de/applications.json"),
    import("@/data/texts/de/emails.json"),
  ],
};

export function englishMessages(): Messages {
  return en;
}

export async function translationsFor(locale: Exclude<Locale, "en">): Promise<Translations> {
  const [pages, applications, emails] = await Promise.all(TRANSLATIONS[locale]());
  return {
    ...(pages.default as Translations),
    applications: applications.default as Translations["applications"],
    emails: emails.default as Translations["emails"],
  };
}

// A namespace a locale hasn't translated yet reads in English; messages.test.ts keeps enabled locales complete.
export async function loadMessages<N extends Namespace>(
  locale: Locale,
  namespace: N,
): Promise<Messages[N]> {
  if (locale === "en") return en[namespace];
  const translated = (await translationsFor(locale))[namespace];
  return (translated as Messages[N] | undefined) ?? en[namespace];
}
