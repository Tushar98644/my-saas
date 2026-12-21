import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ROUTES } from "@/components/site/routes";
import { ENABLED_LOCALES, type Locale } from "@/i18n/config";
import { HIRING_SYSTEMS } from "@/features/jobs/lib/ats/systems";
import type { HiringSystemId } from "@/features/jobs/lib/ats/types";
import { resetEnvForTests } from "@/lib/env";
import { ATS_IDS, atsGuide, guideHeadline, topTip } from "@/content/ats";
import { SEO_PATHS } from "@/content/paths";
import { TEST_ASSETS } from "../assets";
import { headTags, ORIGIN } from "../testing";
import { anchors, checkPage, nodesOf, text } from "./guide-checks";
import { atsGuideIn, renderAtsGuide, renderAtsIndex } from "./ats";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

const render = async (id: HiringSystemId, locale: Locale = "en") =>
  renderAtsGuide(locale, await atsGuideIn(locale, id), TEST_ASSETS);
const between = (html: string, from: string, to: string) =>
  html.slice(html.indexOf(`id=${from}`), html.indexOf(`id=${to}`));

describe("the lean ATS guides", () => {
  it.each(ATS_IDS)("%s shows every sourced note and its source", async (id) => {
    const html = await render(id);
    checkPage(html);
    const words = text(html);
    const hrefs = anchors(html).map((link) => link.href);
    expect(words).toContain(guideHeadline(atsGuide(id)));
    for (const note of HIRING_SYSTEMS[id].notes) {
      expect(words).toContain(note.fact);
      expect(words).toContain(note.todo);
      expect(hrefs).toContain(note.source.url);
    }
    expect(hrefs).toEqual(expect.arrayContaining([SEO_PATHS.jobMatch, ROUTES.studio]));
    expect(html).toContain(`<script type=module src=${TEST_ASSETS.scripts.jobLink}>`);
  });

  it("names each button by where it goes", async () => {
    const html = await render("workday");
    const links = anchors(html);
    const hrefsOf = (label: string) =>
      new Set(links.filter((link) => link.label === label).map((link) => link.href));
    expect(hrefsOf("Match my resume to a job")).toEqual(new Set([SEO_PATHS.jobMatch]));
    expect(hrefsOf("Check my resume")).toEqual(new Set([ROUTES.studio]));
    expect(text(html)).not.toContain("Check your resume free");
  });

  it("checks a job link right in the how-to-tell panel and hands it to the match check", async () => {
    const panel = between(await render("workday"), "spot-title", "file-title");
    expect(/<form[^>]*>/.exec(panel)?.[0]).toContain(`action=${SEO_PATHS.jobMatch}`);
    expect(panel).toMatch(/<input[^>]*name=job[\s>]/);
    expect(text(panel)).toContain("Check my resume against this job");
    expect(text(panel)).toContain("Paste a job link and I'll tell you if the job uses Workday.");
    expect(text(panel)).not.toContain("Tailor step");
  });

  it("puts a match check at the top of the sidebar", async () => {
    const html = await render("workday");
    const aside = html.slice(html.indexOf("<aside"));
    expect(aside.indexOf("id=side-cta-title")).toBeGreaterThan(-1);
    expect(aside.indexOf("id=side-cta-title")).toBeLessThan(aside.indexOf("id=more-title"));
    expect(anchors(aside).map((link) => link.href)).toContain(SEO_PATHS.jobMatch);
  });

  it("links the companies that hire through it, when the job read knows companies by it", async () => {
    expect(await render("workday")).toContain(
      "<a class=lk href=/companies/ats/workday>Companies that hire with Workday</a>",
    );
    expect(await render("greenhouse", "de")).toContain(
      "<a class=lk href=/de/companies/ats/greenhouse>Unternehmen, die mit Greenhouse einstellen</a>",
    );
    expect(await render("taleo")).not.toContain("/companies/ats/");
  });

  it("labels two sources with the same name by what each covers", async () => {
    const words = text(await render("workday"));
    expect(words).toContain("Source: Workday docs on how it reads your file");
    expect(words).toContain("Workday docs on screening questions");
    expect(words).not.toContain("doc.workday.com · on how it reads your file");
    expect(words).toContain(
      "Workday HiredScore release notes (opens in a new tab) doc.workday.com · on AI matching",
    );
    expect(text(await render("greenhouse"))).toContain(
      "my.greenhouse.com · on how people review applicants",
    );
  });

  it("says so when Otto has nothing sourced on how a system reads files, and titles it by what it covers", async () => {
    const ashby = await render("ashby");
    expect(text(ashby)).toContain("Otto's notes don't cover how Ashby reads files yet");
    expect(text(ashby)).toContain("What Ashby does with your application");
    expect(text(ashby)).not.toContain("How Ashby reads your resume");
    expect(headTags(ashby)[0]![1]).toMatch(/^How the Ashby ATS works with your application/);
    expect(text(await render("greenhouse"))).not.toContain("don't cover how");
    const workday = headTags(await render("workday"));
    expect(workday[0]![1]).toMatch(/^How the Workday ATS works and reads your resume/);
    expect(workday).toContainEqual(["canonical", `${ORIGIN}/ats/workday`]);
  });

  it("marks up the guide with the page's own h1 and its sources", async () => {
    const html = await render("greenhouse");
    const h1 = text(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)![1]!);
    const article = nodesOf(html).find((node) => node["@type"] === "TechArticle");
    expect(article?.headline).toBe(h1);
    expect(nodesOf(html).filter((node) => node["@type"] === "BreadcrumbList")).toHaveLength(1);
  });

  it("links every guide from the index, each with its best tip and no thin counts", async () => {
    const html = await renderAtsIndex("en", TEST_ASSETS);
    checkPage(html);
    const words = text(html);
    for (const id of ATS_IDS) {
      expect(html).toContain(`href=/ats/${id}>`);
      expect(words).toContain(topTip(atsGuide(id)));
    }
    expect(words).not.toContain("1 sourced note");
    expect(words).toContain(`${HIRING_SYSTEMS.greenhouse.notes.length} sourced notes`);
  });

  it("speaks French in its article and sends the job link to the French match check", async () => {
    const html = await render("workday", "fr");
    const tags = headTags(html);
    expect(tags).toContainEqual(["canonical", `${ORIGIN}/fr/ats/workday`]);
    expect(tags.filter(([name]) => name?.startsWith("alternate:"))).toHaveLength(
      ENABLED_LOCALES.length + 1,
    );
    expect(tags.find(([name]) => name === "description")![1]!.length).toBeLessThanOrEqual(155);
    expect(nodesOf(html).find((node) => node["@type"] === "TechArticle")?.inLanguage).toBe("fr");
    expect(html).toContain("action=/fr/job-match");
    expect(text(html)).not.toContain("What to do:");
  });
});
