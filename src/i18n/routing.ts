import { isProduction } from "@/lib/env";
import {
  DEFAULT_LOCALE,
  isEnabledLocale,
  localeFromSegment,
  localeSegment,
  type Locale,
} from "./config";

export const LOCALE_COOKIE = "otto_lang";

export function localeCookieOptions() {
  return {
    httpOnly: true,
    sameSite: "lax",
    secure: isProduction(),
    path: "/",
    maxAge: 365 * 24 * 60 * 60,
  } as const;
}

// Their language comes from the cookie, never the URL, so an address works for everyone.
const APP_SECTIONS = [
  "/dashboard",
  "/studio",
  "/account",
  "/reminder",
  "/s",
  "/extension",
] as const;

// Served outside [lang]; routing.test.ts keeps this in step with the folders.
const OUTSIDE_LANG = new Set([
  "api",
  "auth",
  "_next",
  "brand",
  "email",
  "fonts",
  "formats",
  "guides",
  "home",
  "md",
  "sitemaps",
]);

const ROOT_FILES = new Set([
  "/apple-icon",
  "/opengraph-image",
  "/icon.svg",
  "/favicon.ico",
  "/robots.txt",
  "/sitemap.xml",
  "/llms.txt",
  "/llms-full.txt",
  "/blog/rss.xml",
]);

export type LocaleRoute =
  | { action: "pass" }
  | { action: "redirect"; pathname: string; status: 307 | 308; cookie?: Locale }
  | { action: "serve"; locale: Locale; pathname: string };

function isWithin(pathname: string, section: string): boolean {
  return pathname === section || pathname.startsWith(`${section}/`);
}

export function isAppPath(pathname: string): boolean {
  return APP_SECTIONS.some((section) => isWithin(pathname, section));
}

export function cookieLocale(value: string | undefined): Locale | null {
  return isEnabledLocale(value) ? value : null;
}

export function internalPath(locale: Locale, pathname: string): string {
  return `/${localeSegment(locale)}${pathname === "/" ? "" : pathname}`;
}

export function routeLocale(pathname: string, cookie: string | undefined): LocaleRoute {
  const [, first = "", ...rest] = pathname.split("/");
  if (ROOT_FILES.has(pathname) || (rest.length > 0 && OUTSIDE_LANG.has(first))) {
    return { action: "pass" };
  }
  const prefixed = localeFromSegment(first);
  if (prefixed && isEnabledLocale(prefixed)) {
    // Never //host: a protocol-relative Location would leave the site.
    const unprefixed = `/${rest.join("/").replace(/^\/+/, "")}`;
    if (isAppPath(unprefixed)) {
      return { action: "redirect", pathname: unprefixed, status: 307, cookie: prefixed };
    }
    if (prefixed === DEFAULT_LOCALE)
      return { action: "redirect", pathname: unprefixed, status: 308 };
    return { action: "serve", locale: prefixed, pathname: unprefixed };
  }
  const locale = isAppPath(pathname) ? (cookieLocale(cookie) ?? DEFAULT_LOCALE) : DEFAULT_LOCALE;
  return { action: "serve", locale, pathname };
}
