import { BRAND } from "@/config/brand";
import { DEFAULT_LOCALE, isEnabledLocale, isLocale, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/format";
import de from "@/data/texts/de/emails.json";
import en from "@/data/texts/en/emails.json";
import es from "@/data/texts/es/emails.json";
import fr from "@/data/texts/fr/emails.json";
import ptBR from "@/data/texts/pt-BR/emails.json";
import { internalPath } from "@/i18n/routing";

// Emails and bell notes are written by crons and scripts, outside any page, so their words load here directly.

export type EmailMessages = typeof en;

const EMAILS: Record<Locale, unknown> = { en, es, "pt-BR": ptBR, fr, de };

// The account's saved language (user_settings.locale); null, or one we don't have, reads as English.
export function emailLocale(value: unknown): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export function emailMessages(locale: Locale): EmailMessages {
  return EMAILS[locale] as EmailMessages;
}

// /{segment}/… sets the language cookie on the way in; a prefix that isn't live yet would be a 404, so those stay unprefixed.
export function localizedPath(locale: Locale, path: string): string {
  return locale === DEFAULT_LOCALE || !isEnabledLocale(locale) ? path : internalPath(locale, path);
}

export function signOff(locale: Locale): string {
  return fmt(emailMessages(locale).signOff, { mascot: BRAND.mascotName, brand: BRAND.name });
}
