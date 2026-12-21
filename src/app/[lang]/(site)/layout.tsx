import { Geist, Kalam } from "next/font/google";
import type { CSSProperties, ReactNode } from "react";
import { LanguageHintLoader } from "@/components/site/language-hint-loader";
import { languageHints } from "@/components/site/language-hints";
import { languageLinks } from "@/components/site/language-links";
import { newsreader } from "@/components/site/title-font";
import { SiteFooter } from "@/components/site-v2/site-footer";
import "@/components/site-v2/site-v2.css";
import { DEFAULT_LOCALE } from "@/i18n/config";
import { getLocale, MessagesFor } from "@/i18n/server";

// The job board's pages. Each is a static file, the same for every visitor: the browser reads the search from the
// address and asks the API, whose answers the CDN keeps, so a visit runs no function here.
const sans = Geist({ subsets: ["latin"], display: "swap", variable: "--font-board-sans" });
const hand = Kalam({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-hand",
});
// Newsreader's x-height (see .board in globals.css): it keeps the titles a little smaller.
const ADJUST = { "--title-adjust": "0.425" } as CSSProperties;

export default async function BoardLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const links = await languageLinks();
  return (
    <div className={`${sans.variable} ${newsreader.variable} ${hand.variable}`} style={ADJUST}>
      <MessagesFor namespaces={["boardFrame", "board"]}>{children}</MessagesFor>
      <div className="site-v2">
        <SiteFooter locale={locale} languages={links} />
      </div>
      {locale === DEFAULT_LOCALE ? (
        <LanguageHintLoader hints={await languageHints()} links={links} />
      ) : null}
    </div>
  );
}
