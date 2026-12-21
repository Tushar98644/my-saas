"use client";

import Link from "next/link";
import { Otto } from "@/components/mascot/otto";
import { siteButton } from "@/components/site/button";
import { k } from "@/components/site/kit";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";
import { ROUTES } from "./routes";
import { SiteFooterBar } from "./site-footer-bar";
import type { SiteFooterData, SiteNavData } from "./site-links";
import { SiteNavBar } from "./site-nav-bar";

export type NotFoundViewProps = {
  nav: SiteNavData;
  footer: SiteFooterData;
  words: Messages["site"]["notFound"];
  checkMyResume: string;
  home: string;
};

export function NotFoundView({ nav, footer, words, checkMyResume, home }: NotFoundViewProps) {
  return (
    <>
      <SiteNavBar nav={nav} />
      <main id="main" className="relative flex flex-1 items-center [&_*]:scroll-mt-22">
        <div className="container-page flex flex-col items-center gap-5 py-24 text-center sm:py-32">
          <Otto pose="worried" size={160} title={words.otto} className="size-32 sm:size-40" />
          <h1 className="mt-4">{words.title}</h1>
          <p className={cn(k.lead, "max-w-md")}>{words.text}</p>
          <div
            className={
              "mt-4 flex flex-wrap items-center justify-center gap-4 max-sm:flex-col max-sm:items-stretch max-sm:gap-3"
            }
          >
            <Link href={ROUTES.studio} prefetch={false} className={siteButton({ size: "lg" })}>
              {checkMyResume}
            </Link>
            <Link href={home} className={siteButton({ variant: "ghost", size: "lg" })}>
              {words.home}
            </Link>
          </div>
        </div>
      </main>
      {/* No languages: a 404's address isn't a page in any language. */}
      <SiteFooterBar footer={footer} />
    </>
  );
}
