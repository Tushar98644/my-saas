import { readFileSync } from "node:fs";
import path from "node:path";
import { isValidElement, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { Otto } from "@/components/mascot/otto";
import { OttoClient } from "@/components/mascot/otto-client";
import { ROUTES } from "@/components/site/routes";
import { siteButton } from "@/components/site-v2/button";
import { SiteFooterView } from "@/components/site-v2/site-footer-view";
import { setRootLang } from "@/i18n/testing";
import NotFound, { generateMetadata } from "./not-found";

const decode = (value: string) =>
  value.replaceAll("&amp;", "&").replaceAll("&quot;", '"').replaceAll("&#x27;", "'");

// Every element in a tree, props included, without rendering any of them.
function types(node: ReactNode): unknown[] {
  if (Array.isArray(node)) return node.flatMap(types);
  if (!isValidElement<Record<string, ReactNode>>(node)) return [];
  return [node.type, ...Object.values(node.props).flatMap(types)];
}

describe("the 404 page", () => {
  it("leads with checking a resume, and keeps the home page as the second key", async () => {
    const html = renderToStaticMarkup(await NotFound());
    const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
    const keys = [...main.matchAll(/<a([^>]*)>([^<]+)</g)].map(([, attributes = "", label]) => ({
      href: /href="([^"]+)"/.exec(attributes)?.[1],
      className: decode(/class="([^"]+)"/.exec(attributes)?.[1] ?? ""),
      label,
    }));
    expect(keys).toEqual([
      { href: ROUTES.studio, className: siteButton({ size: "lg" }), label: "Add my resume" },
      {
        href: ROUTES.home,
        className: siteButton({ variant: "ghost", size: "lg" }),
        label: "Go to the home page",
      },
    ]);
  });

  it("keeps its title, worried Otto, nav and footer, and lists no languages: its address is no page", async () => {
    expect(await generateMetadata()).toEqual({ title: "Page not found" });
    const html = renderToStaticMarkup(await NotFound());
    expect(html).toContain("Page not found</h1>");
    expect(html).toMatch(/<svg [^>]*role="img" aria-label="[^"]+"/);
    expect(html).toContain('aria-label="Main"');
    expect(html).toContain('<footer id="footer"');
    expect(html).toContain('href="/pricing"');
    expect(html).toContain('href="/privacy"');
    expect(html).not.toContain('aria-label="Language"');
    expect(html).not.toContain("hrefLang");
  });

  it("links the home page in the 404's language", async () => {
    setRootLang("es");
    try {
      const html = renderToStaticMarkup(await NotFound());
      const main = html.slice(html.indexOf("<main"), html.indexOf("</main>"));
      expect(main).toContain('href="/es"');
    } finally {
      setRootLang("en");
    }
  });

  // Next puts this element in the RSC payload of every page under [lang], cached with each of them.
  it("hands Otto and the footer to client parts, so every page carries their props, not their markup", async () => {
    const tree = types(await NotFound());
    expect(tree).toContain(OttoClient);
    expect(tree).toContain(SiteFooterView);
    expect(tree).not.toContain(Otto);
    for (const file of [
      "src/components/mascot/otto-client.tsx",
      "src/components/site-v2/site-footer-view.tsx",
    ]) {
      expect(readFileSync(path.join(process.cwd(), file), "utf8").startsWith('"use client";')).toBe(
        true,
      );
    }
  });
});
