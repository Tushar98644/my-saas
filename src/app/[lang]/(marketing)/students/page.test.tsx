import type { Metadata } from "next";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TITLE_SUFFIX } from "@/components/site/page-metadata";
import { BRAND } from "@/config/brand";
import { FREE_JOB_MATCHES, PLANS } from "@/config/plans";
import { ENABLED_LOCALES } from "@/i18n/config";
import { isPublished } from "@/i18n/publish";
import { setRootLang } from "@/i18n/testing";
import { appUrl } from "@/lib/env";
import { SEO_LIMITS } from "@/lib/seo/limits";
import { STUDENTS_PAGE } from "@/lib/seo-pages/pages";
import StudentsPage, { generateMetadata } from "./page";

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

describe("the students page", () => {
  it("has its own title, description and canonical, matching the page entry", async () => {
    const metadata = await generateMetadata();
    expect(fullTitle(metadata)).toBe(
      STUDENTS_PAGE.absoluteTitle ? STUDENTS_PAGE.title : `${STUDENTS_PAGE.title}${TITLE_SUFFIX}`,
    );
    expect(metadata.description).toBe(STUDENTS_PAGE.description);
    expect(metadata.alternates?.canonical).toBe("/students");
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
      expect(description.length, description).toBeGreaterThanOrEqual(min);
      expect(description.length, description).toBeLessThanOrEqual(max);
      expect(description, locale).not.toMatch(/\{\w+\}/);
      expect(await isPublished(locale, STUDENTS_PAGE.path), locale).toBe(true);
    }
  });

  it("links each free tool to its own page, and names the Free plan's numbers from the config", async () => {
    const html = renderToStaticMarkup(await StudentsPage());
    const text = words(html);
    expect(html.match(/<h1/g)).toHaveLength(1);
    for (const path of [
      "/resume-checker",
      "/dashboard/jobs",
      "/resume-builder",
      "/job-application-tracker",
      "/resume-templates",
      "/resume-examples/new-grad",
      "/privacy",
      "/studio",
    ]) {
      expect(html, path).toContain(`href="${path}"`);
    }
    expect(text).toContain(`Your ${FREE_JOB_MATCHES} closest job matches every day`);
    expect(text).toContain(
      `${PLANS.free.limits.tailor} tailored versions and ${PLANS.free.limits.fix} line fixes a month`,
    );
    expect(text).not.toMatch(/\{\w+\}/);
  });

  it("gives career centres a description to copy, with the page's address, and the contact email", async () => {
    const html = renderToStaticMarkup(await StudentsPage());
    const text = words(html);
    expect(html).toContain('id="career-centres"');
    expect(text).toContain(
      `${BRAND.name} (${appUrl().replace(/\/+$/, "")}/students) has free job search tools`,
    );
    expect(html).toContain(`href="mailto:${BRAND.supportEmail}"`);
  });
});
