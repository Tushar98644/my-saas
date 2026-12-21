import { describe, expect, it } from "vitest";
import { llmsFullTxt } from "@/app/llms-full.txt/full-text";
import { billingOffer } from "@/features/billing/lib/intervals";
import { BLOG_ARTICLES } from "@/content/blog";
import { markdownPath, pageMarkdown, pathOf } from "./page-markdown";

const BASE = "https://www.ottosensei.com";
const SAMPLE = [
  "# Otto Sensei: full text",
  "",
  "## Free tools",
  "",
  `Page: ${BASE}/free-tools`,
  "Free checks.",
  "",
  "### Resume checker",
  "",
  `Page: ${BASE}/resume-checker`,
  "Checks a resume.",
  "",
  "#### Is it free?",
  "",
  "Yes.",
  "",
  "### Plain note",
  "",
  "Not a page.",
  "",
  "## Policies",
  "",
  "- Terms",
].join("\n");

describe("page markdown", () => {
  it("cuts one page per Page: heading, up to the next page or a heading as high as its own", () => {
    const pages = pageMarkdown(SAMPLE, BASE);
    expect([...pages.keys()]).toEqual(["/free-tools", "/resume-checker"]);
    expect(pages.get("/free-tools")).toBe(
      `# Free tools\n\nPage: ${BASE}/free-tools\nFree checks.\n\nFrom Otto Sensei's full text: ${BASE}/llms-full.txt\n`,
    );
    const checker = pages.get("/resume-checker")!;
    expect(checker).toMatch(/^# Resume checker\n/);
    expect(checker).toContain("## Is it free?\n\nYes.");
    expect(checker).not.toContain("Not a page");
    expect(checker).not.toContain("Policies");
  });

  it("names the home page index.md and other pages <path>.md", () => {
    expect(pathOf(BASE, `${BASE}/`)).toBe("/");
    expect(pathOf(`${BASE}/blog/x`, BASE)).toBe("/blog/x");
    expect(pathOf("https://example.com/x", BASE)).toBeNull();
    expect(markdownPath("/")).toBe("/index.md");
    expect(markdownPath("/blog/x")).toBe("/blog/x.md");
  });

  it("has a full copy of every blog article from the real full text", () => {
    const pages = pageMarkdown(llmsFullTxt(BASE, billingOffer()), BASE);
    expect(pages.has("/")).toBe(true);
    expect(pages.has("/pricing")).toBe(true);
    for (const article of BLOG_ARTICLES) {
      const page = pages.get(`/blog/${article.slug}`);
      expect(page, article.slug).toMatch(
        new RegExp(`^# ${article.title.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\n`),
      );
      for (const section of article.sections)
        expect(page, article.slug).toContain(`## ${section.title}`);
    }
    // Every path is one the rewrites in next.config.ts can serve.
    for (const path of pages.keys())
      expect(path).toMatch(/^\/(?:[a-z0-9-]+(?:\/[a-z0-9-]+){0,2})?$/);
  });
});
