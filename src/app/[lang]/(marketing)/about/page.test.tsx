import type { Metadata } from "next";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TITLE_SUFFIX } from "@/components/site/page-metadata";
import { BRAND } from "@/config/brand";
import { ENABLED_LOCALES } from "@/i18n/config";
import { isPublished } from "@/i18n/publish";
import { setRootLang } from "@/i18n/testing";
import { SEO_LIMITS } from "@/lib/seo/limits";
import { ABOUT_PAGE } from "@/lib/seo-pages/pages";
import AboutPage, { generateMetadata } from "./page";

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

afterEach(() => setRootLang("en"));

const fullTitle = ({ title }: Metadata): string => {
  if (typeof title === "string") return `${title}${TITLE_SUFFIX}`;
  if (title && typeof title === "object" && "absolute" in title) return title.absolute;
  throw new Error("no title");
};

const words = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");

describe("the about page", () => {
  it("has its own title, description and canonical, matching the page entry", async () => {
    const metadata = await generateMetadata();
    expect(fullTitle(metadata)).toBe(
      ABOUT_PAGE.absoluteTitle ? ABOUT_PAGE.title : `${ABOUT_PAGE.title}${TITLE_SUFFIX}`,
    );
    expect(metadata.description).toBe(ABOUT_PAGE.description);
    expect(metadata.alternates?.canonical).toBe("/about");
  });

  it("fits a search result and is published in every language", async () => {
    const { min, max } = SEO_LIMITS.description;
    for (const locale of ENABLED_LOCALES) {
      setRootLang(locale.toLowerCase());
      const metadata = await generateMetadata();
      const title = fullTitle(metadata);
      const description = String(metadata.description);
      expect(title.length, title).toBeLessThanOrEqual(SEO_LIMITS.title);
      expect(title.length, title).toBeGreaterThanOrEqual(40);
      expect(title.split(BRAND.name).length - 1, title).toBe(1);
      expect(description.length, description).toBeGreaterThanOrEqual(min);
      expect(description.length, description).toBeLessThanOrEqual(max);
      expect(description, locale).not.toMatch(/\{\w+\}/);
      expect(await isPublished(locale, ABOUT_PAGE.path), locale).toBe(true);
    }
  });

  it("names the founder, says Otto never applies, and links pricing, privacy and the contact email", async () => {
    const html = renderToStaticMarkup(await AboutPage());
    const text = words(html);
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(text).toContain("Otto Sensei is made by Tushar, its founder.");
    expect(text).toContain("It never applies for you.");
    expect(text).toContain("we don't sell your data");
    expect(text).toContain("On Pro, Otto for Chrome");
    for (const path of ["/pricing", "/privacy", "/studio", `mailto:${BRAND.supportEmail}`]) {
      expect(html, path).toContain(`href="${path}"`);
    }
    expect(text).not.toMatch(/\{\w+\}/);
    // The founder's photo and story render nothing until they're filled in.
    expect(html).not.toContain("<figure");
  });
});
