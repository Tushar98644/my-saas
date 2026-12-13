import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { MERCHANT } from "@/app/[lang]/(marketing)/_components/merchant";
import { languageLinks } from "@/components/site/language-links";
import { BRAND, LINKEDIN_URL } from "@/config/brand";
import { pageKey, unprefixedPath } from "@/i18n/pages";
import { publishedPages } from "@/i18n/publish";
import { SiteFooter, siteFooterColumns } from "./site-footer";

vi.mock("next/navigation", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/navigation")>()),
  usePathname: () => "/pricing",
}));

const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ");
const footer = async (locale: "en" | "es" = "en") =>
  renderToStaticMarkup(await SiteFooter({ locale, languages: await languageLinks() }));

describe("the public pages' footer", () => {
  it("has the home page's columns", async () => {
    const columns = await siteFooterColumns("en");
    expect(columns.map((column) => column.title)).toEqual([
      "Product",
      "Free tools",
      "Explore",
      "Company",
      "Legal",
    ]);
  });

  it("links only pages published in its language, the home page's sections and the support address", async () => {
    for (const locale of ["en", "es"] as const) {
      const published = await publishedPages(locale);
      for (const { links } of await siteFooterColumns(locale)) {
        for (const { href } of links) {
          expect(href.startsWith("#"), href).toBe(false);
          if (href === `mailto:${BRAND.supportEmail}` || href === LINKEDIN_URL) continue;
          const key = pageKey(unprefixedPath(href.split("#")[0] ?? href));
          expect(key !== null && published.has(key), href).toBe(true);
        }
      }
    }
    const product = (await siteFooterColumns("en"))[0]?.links.map((link) => link.href);
    expect(product).toEqual(["/#how", "/#jobs", "/#chrome", "/pricing"]);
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
    expect(html).toContain('<h2 id="site-footer-legal">Legal</h2>');
    expect(html).toContain('aria-labelledby="site-footer-legal"');
    expect(html).toMatch(/<div aria-hidden="true" class="[^"]*">Otto Sensei<\/div>/);
  });

  it("speaks the page's language", async () => {
    const html = await footer("es");
    expect(html).toContain(">Explorar<");
    expect(html).toContain('href="/es/pricing"');
    expect(html).toContain('href="/es#how"');
  });
});
