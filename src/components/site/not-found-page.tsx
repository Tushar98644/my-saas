import "@/components/site/site.css";
import type { ComponentType, ReactNode } from "react";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import { localizer } from "@/i18n/pages";
import { publishedPages } from "@/i18n/publish";
import type { NotFoundViewProps } from "./not-found-view";
import { ROUTES } from "./routes";
import { siteFooterData, siteNavData } from "./site-links";

// Next puts a layout's not-found in every page's RSC payload, so the view loads only for a 404.
export async function NotFoundPage({
  locale = DEFAULT_LOCALE,
  fonts,
  View,
}: {
  locale?: Locale;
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
