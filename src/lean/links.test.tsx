import type { ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import FreeToolsPage from "@/app/[lang]/(site)/free-tools/page";
import { IntentLink } from "@/components/site/intent-link";
import { PageLink } from "@/components/site/page-link";
import { TextLink } from "@/components/site/text-link";
import { SiteFooter } from "@/components/site-v2/site-footer";
import { SiteNav } from "@/components/site-v2/site-nav";
import { boardPageHtml } from "@/i18n/messages-testing";
import { setRootLang } from "@/i18n/testing";
import { isLeanPath } from "./paths";

vi.mock("next/font/google", () => {
  const font = () => () => ({ className: "face", variable: "", style: { fontFamily: "serif" } });
  return {
    EB_Garamond: font(),
    Geist: font(),
    Geist_Mono: font(),
    Inter: font(),
    Newsreader: font(),
  };
});

// Every next/link marks itself, so the test can tell it from a plain <a>.
vi.mock("next/link", () => ({
  default: (props: ComponentProps<"a"> & { prefetch?: unknown }) => {
    const anchor = { ...props };
    delete anchor.prefetch;
    return <a {...anchor} href={String(props.href)} data-next-link="" />;
  },
}));

afterEach(() => setRootLang("en"));

// Each next/link's href in the markup.
const nextLinks = (html: string) =>
  [...html.matchAll(/<a\b[^>]*>/g)]
    .map(([tag]) => tag)
    .filter((tag) => tag.includes("data-next-link"))
    .map((tag) => /href="([^"]*)"/.exec(tag)?.[1] ?? "");

describe("links into lean pages", () => {
  it("are plain <a>, never next/link, from the link components", () => {
    for (const href of [
      "/es/salary-to-hourly-calculator/25-an-hour",
      "/salary-to-hourly-calculator",
      "/",
      "/pricing",
      "/es/pricing",
      "/map/london",
    ]) {
      for (const html of [
        renderToStaticMarkup(<IntentLink href={href}>x</IntentLink>),
        renderToStaticMarkup(<TextLink href={href}>x</TextLink>),
        renderToStaticMarkup(
          <PageLink href={href} prefetch={false}>
            x
          </PageLink>,
        ),
      ]) {
        expect(html).toContain(`href="${href}"`);
        expect(nextLinks(html)).toEqual([]);
        expect(html).not.toContain("prefetch");
      }
    }
    // Any other page keeps next/link.
    expect(nextLinks(renderToStaticMarkup(<PageLink href="/resume-checker">x</PageLink>))).toEqual([
      "/resume-checker",
    ]);
  });

  it("are plain <a> to the salary hub from the free tools page, and in the nav and footer", async () => {
    for (const lang of ["en", "es"]) {
      setRootLang(lang);
      const locale = lang === "es" ? "es" : "en";
      const html = await boardPageHtml(
        <>
          {await FreeToolsPage()}
          {await SiteNav({ locale })}
          {await SiteFooter({ locale })}
        </>,
      );
      const hub =
        lang === "es" ? "/es/salary-to-hourly-calculator" : "/salary-to-hourly-calculator";
      expect(html, lang).toContain(`href="${hub}"`);
      expect(nextLinks(html).filter(isLeanPath), lang).toEqual([]);
    }
    expect(isLeanPath("/es/salary-to-hourly-calculator")).toBe(true);
  });
});
