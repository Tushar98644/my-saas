import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ResumeBuilderPage from "@/app/[lang]/(marketing)/resume-builder/page";
import NotFound from "@/app/[lang]/not-found";
import { SiteFooter } from "@/components/site-v2/site-footer";
import { SiteNav } from "@/components/site-v2/site-nav";
import { isLeanPath } from "@/lean/paths";
import { IntentLink } from "./intent-link";
import { ROUTES } from "./routes";
import { TextLink } from "./text-link";

type Rendered = { href: string; prefetch: unknown };

const rendered = vi.hoisted(() => [] as Rendered[]);

vi.mock("next/link", () => ({
  default: ({
    href,
    prefetch,
    children,
  }: {
    href: string;
    prefetch?: unknown;
    children?: ReactNode;
  }) => {
    rendered.push({ href, prefetch });
    return <a href={href}>{children}</a>;
  },
}));

function linksIn(node: ReactNode): Rendered[] {
  rendered.length = 0;
  renderToStaticMarkup(node);
  return [...rendered];
}

const studioLinks = (links: Rendered[]) => links.filter((link) => link.href === ROUTES.studio);

const NAV = await SiteNav({ locale: "en" });
const FOOTER = await SiteFooter({ locale: "en" });
const NOT_FOUND = await NotFound();
const BUILDER = await ResumeBuilderPage();

beforeEach(() => {
  rendered.length = 0;
});

describe("IntentLink", () => {
  it("doesn't prefetch a link just because it is on screen", () => {
    expect(linksIn(<IntentLink href={ROUTES.studio}>Open</IntentLink>)).toEqual([
      { href: ROUTES.studio, prefetch: false },
    ]);
    expect(linksIn(<TextLink href={ROUTES.privacy}>Privacy</TextLink>)).toEqual([
      { href: ROUTES.privacy, prefetch: false },
    ]);
  });
});

describe("links to the studio", () => {
  it.each([
    ["the bar's button", NAV],
    ["the resume builder's buttons and Free plan card", BUILDER],
    ["the 404 page", NOT_FOUND],
  ])("leave the studio's code alone until someone reaches for %s", (_, node) => {
    const links = studioLinks(linksIn(node));
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) expect(link.prefetch).toBe(false);
  });
});

describe("site chrome", () => {
  it("never prefetches a page from the bar or the footer, and links the job board's as plain <a>", () => {
    const links = linksIn(
      <>
        {NAV}
        {FOOTER}
      </>,
    );
    expect(links.length).toBeGreaterThan(0);
    for (const link of links) {
      expect(link.prefetch, link.href).toBe(false);
      expect(isLeanPath(link.href), link.href).toBe(false);
    }
  });
});
