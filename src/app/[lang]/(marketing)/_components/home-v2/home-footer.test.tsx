import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MERCHANT } from "@/app/[lang]/(marketing)/_components/merchant";
import { languageLinks } from "@/components/site/language-links";
import { BRAND, LINKEDIN_URL } from "@/config/brand";
import { pageKey, unprefixedPath } from "@/i18n/pages";
import { publishedPages } from "@/i18n/publish";
import { footerColumns, HomeFooter } from "./home-footer";

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  usePathname: () => "/",
}));

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ");
const footer = async (locale: "en" | "es" = "en") =>
  renderToStaticMarkup(await HomeFooter({ locale, languages: await languageLinks() }));

describe("the home page's footer", () => {
  it("has c4's columns, with Explore standing in for the city pages that don't exist yet", async () => {
    const columns = await footerColumns("en");
    expect(columns.map((column) => column.title)).toEqual([
      "Product",
      "Free tools",
      "Explore",
      "Company",
      "Legal",
    ]);
    const labels = columns.flatMap((column) => column.links.map((link) => link.label));
    for (const missing of ["Today", "About", "Changelog", "Remote", "London", "Berlin"]) {
      expect(labels).not.toContain(missing);
    }
  });

  it("links only pages published in its language, the page's own sections and the support address", async () => {
    for (const locale of ["en", "es"] as const) {
      const published = await publishedPages(locale);
      for (const { links } of await footerColumns(locale)) {
        for (const { href } of links) {
          if (
            href.startsWith("#") ||
            href === `mailto:${BRAND.supportEmail}` ||
            href === LINKEDIN_URL
          )
            continue;
          const key = pageKey(unprefixedPath(href));
          expect(key !== null && published.has(key), href).toBe(true);
        }
      }
    }
  });

  it("keeps who takes the payments and the language links", async () => {
    const html = await footer();
    const year = new Date().getUTCFullYear();
    expect(text(html)).toContain(`© ${year} ${BRAND.name} · Payments by ${MERCHANT.name}`);
    expect(html).toContain('aria-label="Language"');
    expect(html).toContain('hrefLang="es"');
    expect(html).toContain(`href="mailto:${BRAND.supportEmail}"`);
    expect(html).toContain(`href="${LINKEDIN_URL}"`);
  });

  it("names each column for screen readers and hides the big wordmark", async () => {
    const html = await footer();
    expect(html).toContain('<nav aria-label="Footer"');
    expect(html).toContain('<h2 id="home-footer-legal">Legal</h2>');
    expect(html).toContain('aria-labelledby="home-footer-legal"');
    expect(html).toMatch(/<div aria-hidden="true" class="[^"]*">Otto Sensei<\/div>/);
  });

  it("speaks the page's language", async () => {
    const html = await footer("es");
    expect(html).toContain(">Explorar<");
    expect(html).toContain('href="/es/pricing"');
  });
});
