import { describe, expect, it } from "vitest";
import { PRICES_USD } from "@/config/plans";
import { formatFor } from "@/i18n/intl";
import { englishMessages } from "@/i18n/messages";
import { TEMPLATE_LIST } from "@/features/resume/lib/pdf/templates";
import { nodeText } from "@/lib/seo/node-text";
import { ATS_GUIDES, GENERAL_ADVICE, guideHeadline, isIndexed } from "@/content/ats";
import { COMPETITORS, compareTitle, ottoReasons } from "@/content/compare";
import { ROLE_EXAMPLES } from "@/content/examples";
import { calendarDate, calendarMonth, exampleHeadline } from "@/content/pages";
import { noAccountTools } from "@/content/free-tools";
import { OTTO_JOBS_MCP_PATH, SEO_PATHS } from "@/content/paths";
import { homeFaq } from "@/components/marketing/faq";
import { priceCopy } from "@/components/marketing/price-copy";
import { faqItems, PLAN_NAMES } from "@/components/marketing/product-copy";
import { trackerContent } from "../[lang]/(marketing)/job-application-tracker/content";
import { jobMatchFaq } from "../[lang]/(marketing)/job-match/faq";
import { billingFaq } from "@/components/marketing/billing-faq";
import { builderContent } from "../[lang]/(marketing)/resume-builder/content";
import { COMMON, TEMPLATES_FAQ } from "../[lang]/(marketing)/resume-templates/content";
import { llmsFullTxt } from "./full-text";

const BASE = "https://www.ottosensei.com";
const text = llmsFullTxt(BASE, { pro: ["week", "month", "3month"] });
const EN = englishMessages();
const FORMAT = formatFor("en");
const PRICES = priceCopy(EN.pricing, FORMAT);
const SAME = (path: string) => path;
const TRACKER = trackerContent(EN.product.tracker, FORMAT, PRICES);
const { faq: BUILDER_FAQ, india: INDIA_NOTES } = builderContent(
  EN.product.builder,
  FORMAT,
  SAME,
  PRICES,
);
const TOOLS = [TRACKER];
const JOB_MATCH_FAQ = jobMatchFaq(englishMessages().jobMatch.faq, formatFor("en"), (path) => path);
const BILLING_FAQ = billingFaq(EN.pricing, FORMAT, SAME);
const HOME_FAQ = homeFaq(EN.home, FORMAT, SAME, PRICES);

describe("llms-full.txt", () => {
  it("opens with a title and the same product summary as llms.txt", () => {
    const lines = text.split("\n");
    expect(lines[0]).toBe("# Otto Sensei: full text");
    expect(lines[2]).toMatch(/^> Otto Sensei is a web app for job seekers\./);
    expect(text).toContain("What it doesn't do:");
  });

  it("quotes every FAQ the site shows, word for word", () => {
    const examples = ROLE_EXAMPLES.flatMap((example) => example.faq);
    const faqs = [...HOME_FAQ, ...BILLING_FAQ, ...JOB_MATCH_FAQ, ...TEMPLATES_FAQ, ...BUILDER_FAQ];
    const tools = TOOLS.flatMap((tool) => tool.faq);
    for (const item of [
      ...faqs,
      ...examples,
      ...tools,
      ...faqItems(EN.freeTools.faq, EN.freeTools.faq, PLAN_NAMES),
    ]) {
      expect(text).toContain(item.question);
      expect(text).toContain(nodeText(item.answer));
    }
  });

  it("carries the free tools hub, each served tool page, Otto for Chrome and Otto Jobs", () => {
    expect(text).toContain(`## Free tools (no account)\n\nPage: ${BASE}${SEO_PATHS.freeTools}\n`);
    for (const tool of noAccountTools()) expect(text).toContain(`${BASE}${tool.page.path}`);
    expect(text).toContain(`## Otto for Chrome\n\nPage: ${BASE}/chrome-extension\n`);
    expect(text).toContain("Otto never presses Submit.");
    expect(text).toMatch(/Fill with Otto and Draft with Otto come with Pro\b/);
    expect(text).toContain(`## Otto Jobs MCP\n\nPage: ${BASE}/free-tools#mcp\n`);
    expect(text).toContain(`Server URL: ${BASE}${OTTO_JOBS_MCP_PATH}`);
  });

  it("carries each tool page: its page link, intro, features and steps", () => {
    for (const [path, tool] of [[SEO_PATHS.applicationTracker, TRACKER]] as const) {
      expect(text).toContain(`Page: ${BASE}${path}\n`);
      expect(text).toContain(tool.intro);
      for (const note of [...tool.features, ...tool.steps]) {
        expect(text).toContain(`- ${note.title}: ${nodeText(note.text)}`);
      }
    }
  });

  it("prices only what's on sale, from the plan config", () => {
    expect(text).toContain(`$${PRICES_USD.pro.month} a month`);
    expect(text).toContain(`$${PRICES_USD.pro.week} a week`);
    expect(text).toContain(`$${PRICES_USD.pro["3month"]} every 3 months`);
    expect(text).not.toMatch(/\bMax\b|once a year/);
    const onlyMonth = llmsFullTxt(BASE, { pro: ["month"] });
    expect(onlyMonth).not.toContain(`$${PRICES_USD.pro["3month"]} every 3 months`);
  });

  it("makes no job count claim that could go stale", () => {
    expect(text).not.toMatch(/\d[\d,]*\+ open jobs/);
  });

  it("describes every format and what they share", () => {
    for (const info of TEMPLATE_LIST) {
      expect(text).toContain(info.description);
      expect(text).toContain(info.bestFor);
    }
    for (const point of COMMON) expect(text).toContain(point.text);
  });

  it("carries every indexed guide in full, with each note's tip and source, and no thin guide", () => {
    for (const tip of GENERAL_ADVICE) expect(text).toContain(tip.text);
    for (const guide of ATS_GUIDES) {
      const page = `${BASE}/ats/${guide.id}`;
      if (!isIndexed(guide)) {
        expect(text).not.toContain(page);
        continue;
      }
      expect(text).toContain(`### ${guideHeadline(guide)}`);
      expect(text).toContain(`Page: ${page}\n`);
      expect(text).toContain(guide.what);
      for (const note of guide.notes) {
        expect(text).toContain(note.fact);
        expect(text).toContain(`What to do: ${note.todo}`);
        expect(text).toContain(note.source.url);
      }
    }
  });

  it("carries every comparison: why Otto, both sides of the table and the sources", () => {
    for (const competitor of COMPETITORS) {
      expect(text).toContain(
        competitor.asListed
          ? `As listed in ${calendarMonth(competitor.checked)}.`
          : `Checked on ${calendarDate(competitor.checked)}.`,
      );
      expect(text).toContain(`### ${compareTitle(competitor)}`);
      expect(text).not.toContain(`Pick ${competitor.name} if`);
      for (const note of ottoReasons(competitor)) expect(text).toContain(note.text);
      for (const row of competitor.rows) {
        expect(text).toContain(row.them.answer);
        if (row.them.detail) expect(text).toContain(row.them.detail);
      }
      for (const source of competitor.sources) expect(text).toContain(source.url);
    }
  });

  it("carries the resume builder and every example: lines, skills, tips and mistakes", () => {
    for (const note of INDIA_NOTES) expect(text).toContain(note.title);
    for (const example of ROLE_EXAMPLES) {
      expect(text).toContain(`### ${exampleHeadline(example)}`);
      expect(text).toContain(`Page: ${BASE}/resume-examples/${example.slug}\n`);
      for (const line of example.lines) expect(text).toContain(`After: ${line.strong}`);
      for (const note of [...example.tips, ...example.mistakes]) expect(text).toContain(note.text);
    }
  });

  it("links only to the site's own origin for its pages", () => {
    const pages = [...text.matchAll(/^Page: (\S+)$/gm)].map((match) => match[1]);
    expect(pages.length).toBeGreaterThan(10);
    for (const page of pages) expect(page?.startsWith(BASE)).toBe(true);
  });
});
