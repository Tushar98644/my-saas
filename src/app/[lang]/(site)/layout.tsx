import { Kalam } from "next/font/google";
import type { CSSProperties, ReactNode } from "react";
import { LanguageHintLoader } from "@/components/site/language-hint-loader";
import { languageHints } from "@/components/site/language-hints";
import { languageLinks } from "@/components/site/language-links";
import { geist } from "@/components/site/text-font";
import { newsreader } from "@/components/site/title-font";
import { SiteFooter } from "@/components/site/site-footer";
import "@/components/site/site.css";
import { DEFAULT_LOCALE } from "@/i18n/config";
import { getLocale, MessagesFor } from "@/i18n/server";

// Static, the same for every visitor: the browser reads the search from the address.
const hand = Kalam({
  weight: "400",
  subsets: ["latin"],
  display: "swap",
  preload: false,
  variable: "--font-hand",
});
const ADJUST = { "--title-adjust": "0.425" } as CSSProperties;

export default async function BoardLayout({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const links = await languageLinks();
  return (
    <div className={`${geist.variable} ${newsreader.variable} ${hand.variable}`} style={ADJUST}>
      <MessagesFor namespaces={["boardFrame"]}>{children}</MessagesFor>
      <div className="site-v2">
        <SiteFooter locale={locale} languages={links} />
      </div>
      {locale === DEFAULT_LOCALE ? (
        <LanguageHintLoader hints={await languageHints()} links={links} />
      ) : null}
    </div>
  );
}
