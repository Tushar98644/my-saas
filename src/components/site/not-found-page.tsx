import "@/components/site/site.css";
import type { ComponentType, ReactNode } from "react";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import { localizer } from "@/i18n/pages";
import { publishedPages } from "@/i18n/publish";
import type { NotFoundViewProps } from "./not-found-view";
import { ROUTES } from "./routes";
import { siteFooterData, siteNavData } from "./site-links";

// Its async parts are awaited here, so it renders in one pass (tests too). The 404 in a page's language (src/app/[lang]/not-found.tsx), and in English for URLs no route matches (src/app/global-not-found.tsx).
// Next puts a layout's not-found element in the RSC payload of every page below it, and loads its client parts there
// too. So that one takes LazyNotFoundView, loaded only when a 404 shows, and each page carries just its words and links.
export async function NotFoundPage({
  locale = DEFAULT_LOCALE,
  fonts,
  View,
}: {
  locale?: Locale;
  // <NotFoundFonts />, drawn by each 404 screen itself (src/app/site-fonts.test.ts).
  fonts: ReactNode;
  View: ComponentType<NotFoundViewProps>;
}) {
  const site = await loadMessages(locale, "site");
  const href = localizer(locale, await publishedPages(locale));
  return (
    <div className="site-v2 flex min-h-dvh flex-col">
      {fonts}
      <View
        nav={await siteNavData(locale)}
        footer={await siteFooterData(locale)}
        words={site.notFound}
        checkMyResume={site.checkMyResume}
        home={href(ROUTES.home)}
      />
    </div>
  );
}
