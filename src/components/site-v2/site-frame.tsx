import "./site-v2.css";
import type { ReactNode } from "react";
import { SmoothScroll } from "@/app/[lang]/(marketing)/_components/smooth-scroll";
import { LanguageHintLoader } from "@/components/site/language-hint-loader";
import { languageHints } from "@/components/site/language-hints";
import { languageLinks } from "@/components/site/language-links";
import { DEFAULT_LOCALE } from "@/i18n/config";
import { getLocale } from "@/i18n/server";
import { cn } from "@/lib/utils";
import { SITE_V2_FONT_CLASSES, SiteV2Fonts } from "./fonts";
import k from "./kit.module.css";
import { SiteFooter } from "./site-footer";
import { SiteNav } from "./site-nav";

// A public page's frame: the home page's nav, side rails and footer around its <main> (the skip link targets #main).
export async function SiteFrame({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const links = await languageLinks();
  return (
    <div className={cn(SITE_V2_FONT_CLASSES, "site-v2 flex min-h-dvh flex-col")}>
      <SiteV2Fonts />
      <SmoothScroll />
      <SiteNav locale={locale} />
      <main id="main" className={cn("flex-1", "[&_[id]]:scroll-mt-22", k.rail)}>
        {children}
      </main>
      <SiteFooter locale={locale} languages={links} />
      {locale === DEFAULT_LOCALE ? (
        <LanguageHintLoader hints={await languageHints()} links={links} />
      ) : null}
    </div>
  );
}
