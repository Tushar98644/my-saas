import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { TITLE_SUFFIX } from "@/components/site/page-metadata";
import { ENABLED_LOCALES } from "@/i18n/config";
import { isPublished } from "@/i18n/publish";
import { setRootLang } from "@/i18n/testing";
import { SEO_LIMITS } from "@/lib/seo/limits";
import { TWO_WEEKS_NOTICE_PAGE } from "@/lib/seo-pages/pages";
import TwoWeeksNoticePage, { generateMetadata } from "./page";

afterEach(() => setRootLang("en"));

type Node = Record<string, unknown>;
const jsonLd = (html: string): Node[] =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
    (match) => JSON.parse(match[1]!) as Node,
  );

describe("the two weeks notice page", () => {
  it("has its own title, description and canonical, matching the page entry", async () => {
    const metadata = await generateMetadata();
    expect(metadata.title).toBe(TWO_WEEKS_NOTICE_PAGE.title);
    expect(metadata.description).toBe(TWO_WEEKS_NOTICE_PAGE.description);
    expect(metadata.alternates?.canonical).toBe("/two-weeks-notice-letter");
  });

  it("fits a search result and is published in every language", async () => {
    const { min, max } = SEO_LIMITS.description;
    for (const locale of ENABLED_LOCALES) {
      setRootLang(locale.toLowerCase());
      const metadata = await generateMetadata();
      const title = `${String(metadata.title)}${TITLE_SUFFIX}`;
      const description = String(metadata.description);
      expect(title.length, title).toBeLessThanOrEqual(SEO_LIMITS.title);
      expect(title.length, title).toBeGreaterThanOrEqual(40);
      expect(description.length, description).toBeGreaterThanOrEqual(min);
      expect(description.length, description).toBeLessThanOrEqual(max);
      expect(await isPublished(locale, TWO_WEEKS_NOTICE_PAGE.path), locale).toBe(true);
    }
  });

  it("renders one h1, the form, the FAQ and a free tool's structured data", async () => {
    const html = renderToStaticMarkup(await TwoWeeksNoticePage());
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain("Your last day");
    expect(html).toContain("Add your name, company, job title and last day to see your letter.");
    expect(html).toContain("Can I resign effective immediately?");
    const nodes = jsonLd(html);
    const app = nodes.find((node) => node["@type"] === "WebApplication");
    expect(app).toMatchObject({ isAccessibleForFree: true, inLanguage: "en" });
    expect(nodes.some((node) => node["@type"] === "FAQPage")).toBe(false);
  });
});
