import { Geist, Instrument_Serif, Kalam, Newsreader } from "next/font/google";
import type { CSSProperties, ReactNode } from "react";
import { LanguageHintLoader } from "@/components/site/language-hint-loader";
import { languageHints } from "@/components/site/language-hints";
import { languageLinks } from "@/components/site/language-links";
import { SiteFooter } from "@/components/site-v2/site-footer";
import "@/components/site-v2/site-v2.css";
import { DEFAULT_LOCALE } from "@/i18n/config";
import { getLocale, MessagesFor } from "@/i18n/server";

// The job board's pages. Each is a static file, the same for every visitor: the browser reads the search from the
// address and asks the API, whose answers the CDN keeps, so a visit runs no function here.
const sans = Geist({ subsets: ["latin"], display: "swap", variable: "--font-board-sans" });
const serif = Instrument_Serif({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-board-serif",
});
const hand = Kalam({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-hand",
});
// Titles; --title-adjust (the face's x-height, see .root in board.module.css) keeps them a little smaller.
const title = Newsreader({
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
  variable: "--font-board-title",
});
const ADJUST = { "--title-adjust": "0.425" } as CSSProperties;

export default async function BoardLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const links = await languageLinks();
  return (
    <div
      className={`${sans.variable} ${serif.variable} ${title.variable} ${hand.variable}`}
      style={ADJUST}
    >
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
