import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it } from "vitest";
import { TITLE_SUFFIX } from "@/components/site/page-metadata";
import { PLANS } from "@/config/plans";
import { ENABLED_LOCALES } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import { isPublished } from "@/i18n/publish";
import { setRootLang } from "@/i18n/testing";
import { PASTED_LINES_MAX } from "@/features/resume/lib/lint/pasted";
import { SEO_LIMITS } from "@/lib/seo/limits";
import { BULLET_CHECKER_PAGE } from "@/content/tools/bullet-checker";
import BulletCheckerPage, { generateMetadata } from "./page";

afterEach(() => setRootLang("en"));

type Node = Record<string, unknown>;
const jsonLd = (html: string): Node[] =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map(
    (match) => JSON.parse(match[1]!) as Node,
  );
const text = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");

describe("the resume bullet checker page", () => {
  it("has its own title, description, canonical and share card", async () => {
    const metadata = await generateMetadata();
    expect(metadata.title).toBe("Free resume bullet point checker");
    expect(metadata.description).toContain(`Paste up to ${PASTED_LINES_MAX} resume lines`);
    expect(metadata.alternates?.canonical).toBe("/resume-bullet-checker");
    expect(metadata.openGraph).toMatchObject({ url: "/resume-bullet-checker" });
  });

  it("says the same as the page entry the sitemap and llms.txt will read", async () => {
    const metadata = await generateMetadata();
    expect(metadata.title).toBe(BULLET_CHECKER_PAGE.title);
    expect(metadata.description).toBe(BULLET_CHECKER_PAGE.description);
    expect(BULLET_CHECKER_PAGE.path).toBe("/resume-bullet-checker");
  });

  it("fits a search result in every language", async () => {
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
    }
  });

  it("is published in every language, each linking the others", async () => {
    for (const locale of ENABLED_LOCALES) {
      expect(await isPublished(locale, BULLET_CHECKER_PAGE.path), locale).toBe(true);
    }
    const metadata = await generateMetadata();
    expect(metadata.alternates?.languages).toMatchObject({
      es: "/es/resume-bullet-checker",
      de: "/de/resume-bullet-checker",
      "x-default": "/resume-bullet-checker",
    });
  });

  it("renders one h1, the tool, the FAQ and a free tool's structured data", async () => {
    const html = renderToStaticMarkup(await BulletCheckerPage());
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain("Check my lines");
    expect(html).toContain("Try example lines");
    expect(html).toContain("What the checker does");
    const nodes = jsonLd(html);
    const app = nodes.find((node) => node["@type"] === "WebApplication");
    expect(app).toMatchObject({ isAccessibleForFree: true, inLanguage: "en" });
    expect(String(app?.url)).toMatch(/\/resume-bullet-checker$/);
    expect(nodes.some((node) => node["@type"] === "FAQPage")).toBe(false);
  });

  it("names the fix allowances from config and claims no score or outcome", async () => {
    const words = text(renderToStaticMarkup(await BulletCheckerPage()));
    expect(words).toContain(`A free account includes ${PLANS.free.limits.fix} line fixes a month`);
    expect(words).toContain(
      `${PLANS.pro.name} includes ${PLANS.pro.limits.fix.toLocaleString("en-US")}`,
    );
    expect(words).not.toMatch(/ats score|beat the ats|get (more )?interviews|guarantee|\d+\s*%/i);
  });

  it("keeps the check the only primary action and sends the jobs link through the page", async () => {
    const html = renderToStaticMarkup(await BulletCheckerPage());
    expect(html.match(/bg-\(--brand\)/g)).toHaveLength(1);
    expect(html).toMatch(/<a[^>]*href="\/dashboard\/jobs"[^>]*>See jobs that fit your resume/);
  });

  it("serves Spanish with Spanish links, examples and words", async () => {
    setRootLang("es");
    const t = await loadMessages("es", "bulletChecker");
    const html = renderToStaticMarkup(await BulletCheckerPage());
    expect(html).toContain(t.tool.submit);
    expect(html).not.toContain("Check my lines");
    expect(html).not.toContain("These lines are from a job");
    const app = jsonLd(html).find((node) => node["@type"] === "WebApplication");
    expect(app?.inLanguage).toBe("es");
    expect(String(app?.url)).toMatch(/\/es\/resume-bullet-checker$/);
    expect(html).toContain('href="/es/pricing"');
  });
});
