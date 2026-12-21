import "@/components/site/site.css";
import Link from "next/link";
import type { ReactNode } from "react";
import { OttoClient } from "@/components/mascot/otto-client";
import { siteButton } from "@/components/site/button";
import { k } from "@/components/site/kit";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteNav } from "@/components/site/site-nav";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import { localizer } from "@/i18n/pages";
import { publishedPages } from "@/i18n/publish";
import { cn } from "@/lib/utils";
import { ROUTES } from "./routes";

// Its async parts are awaited here, so it renders in one pass (tests too). The 404 in a page's language (src/app/[lang]/not-found.tsx), and in English for URLs no route matches (src/app/global-not-found.tsx).
// Next puts a layout's not-found element in the RSC payload of every page below it, so Otto and the footer are client
// parts here: each cached page carries their props, not Otto's drawing and the footer's markup (about 10 KB a page).
export async function NotFoundPage({
  locale = DEFAULT_LOCALE,
  fonts,
}: {
  locale?: Locale;
  // <NotFoundFonts />, drawn by each 404 screen itself (src/app/site-fonts.test.ts).
  fonts: ReactNode;
}) {
  const site = await loadMessages(locale, "site");
  const href = localizer(locale, await publishedPages(locale));
  return (
    <div className="site-v2 flex min-h-dvh flex-col">
      {fonts}
      {await SiteNav({ locale })}
      <main id="main" className="relative flex flex-1 items-center [&_*]:scroll-mt-22">
        <div className="container-page flex flex-col items-center gap-5 py-24 text-center sm:py-32">
          <OttoClient
            pose="worried"
            size={160}
            title={site.notFound.otto}
            className="size-32 sm:size-40"
          />
          <h1 className="mt-4">{site.notFound.title}</h1>
          <p className={cn(k.lead, "max-w-md")}>{site.notFound.text}</p>
          <div
            className={
              "mt-4 flex flex-wrap items-center justify-center gap-4 max-sm:flex-col max-sm:items-stretch max-sm:gap-3"
            }
          >
            <Link href={ROUTES.studio} prefetch={false} className={siteButton({ size: "lg" })}>
              {site.checkMyResume}
            </Link>
            <Link href={href(ROUTES.home)} className={siteButton({ variant: "ghost", size: "lg" })}>
              {site.notFound.home}
            </Link>
          </div>
        </div>
      </main>
      {/* No languages: a 404's address isn't a page in any language. */}
      {await SiteFooter({ locale })}
    </div>
  );
}
