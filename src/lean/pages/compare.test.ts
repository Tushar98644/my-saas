import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ROUTES } from "@/components/site/routes";
import { ENABLED_LOCALES, type Locale } from "@/i18n/config";
import { resetEnvForTests } from "@/lib/env";
import { COMPETITORS, ottoReasons } from "@/lib/seo-pages/compare";
import { competitorsIn } from "@/lib/seo-pages/locales";
import { calendarDate, calendarMonth } from "@/lib/seo-pages/pages";
import { SEO_PATHS } from "@/lib/seo-pages/paths";
import { TEST_ASSETS } from "../assets";
import { headTags, ORIGIN } from "../testing";
import { anchors, checkPage, nodesOf, text } from "./guide-checks";
import { renderCompare, renderCompareIndex } from "./compare";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

const render = async (slug: string, locale: Locale = "en") =>
  renderCompare(
    locale,
    (await competitorsIn(locale)).find((one) => one.slug === slug)!,
    TEST_ASSETS,
  );

describe("the lean comparison pages", () => {
  it.each(COMPETITORS.map((one) => one.slug))(
    "%s shows both sides and its sources",
    async (slug) => {
      const competitor = COMPETITORS.find((one) => one.slug === slug)!;
      const html = await render(slug);
      checkPage(html);
      const words = text(html);
      expect(words).toContain(`Otto Sensei vs ${competitor.name}`);
      expect(words).toContain(
        competitor.asListed
          ? `as listed in ${calendarMonth(competitor.checked)}`
          : calendarDate(competitor.checked),
      );
      expect(words.includes("the ones it showed in India")).toBe(
        Boolean(competitor.pricedByCountry),
      );
      for (const row of competitor.rows) {
        for (const cell of [row.otto, row.them]) {
          expect(words).toContain(cell.answer);
          if (cell.detail) expect(words).toContain(cell.detail);
        }
      }
      for (const note of [...competitor.differences, ...competitor.extras])
        expect(words).toContain(note.text);
      const hrefs = anchors(html).map((link) => link.href);
      for (const source of competitor.sources) expect(hrefs).toContain(source.url);
      expect(words).toContain(`${competitor.name} is a trademark of its owner`);
    },
  );

  it.each(COMPETITORS.map((one) => one.slug))(
    "%s leads with why Otto, and never argues the other side's case",
    async (slug) => {
      const competitor = COMPETITORS.find((one) => one.slug === slug)!;
      const html = await render(slug);
      const words = text(html);
      const at = (needle: string) => words.indexOf(needle);
      expect(at("Run the free match check")).toBeGreaterThan(-1);
      expect(at("Run the free match check")).toBeLessThan(at("Why pick Otto Sensei"));
      expect(at("Why pick Otto Sensei")).toBeLessThan(
        at(`Otto and ${competitor.name}, side by side`),
      );
      expect(words).not.toContain(`Pick ${competitor.name} if`);
      expect(words).not.toContain(`What ${competitor.name} does well`);
      const between = (from: string, to: string) =>
        anchors(html.slice(html.indexOf(`id=${from}`), html.indexOf(`id=${to}`))).map(
          (link) => link.href,
        );
      expect(between("verdict-title", "reasons-title")).toContain(SEO_PATHS.jobMatch);
      expect(between("pick-title", "sources-title")).toEqual(
        expect.arrayContaining([SEO_PATHS.jobMatch, ROUTES.studio]),
      );
    },
  );

  it("says the price contrast in the first screen, only for a plain monthly price", async () => {
    const jobscan = text(await render("jobscan"));
    const line =
      "Otto's job-match check is free, with no account. Jobscan Premium is $49.95 a month (checked December 17, 2026).";
    expect(jobscan).toContain(line);
    expect(jobscan.indexOf(line)).toBeLessThan(jobscan.indexOf("Run the free match check"));
    expect(text(await render("huntr"))).toContain("Huntr Pro is $40 a month");
    expect(text(await render("teal"))).not.toContain("job-match check is free, with no account");
    expect(text(await render("jobscan", "de"))).toContain("Jobscan Premium kostet 49,95");
  });

  it("takes its title as written, marks up the article with the page's own h1 and date", async () => {
    const html = await render("rezi");
    const tags = headTags(html);
    expect(tags).toContainEqual(["title", "Rezi alternative: Otto Sensei vs Rezi compared"]);
    expect(tags).toContainEqual(["og:title", "Rezi alternative: Otto Sensei vs Rezi compared"]);
    expect(tags).toContainEqual(["canonical", `${ORIGIN}/compare/rezi`]);
    const h1 = text(/<h1[^>]*>([\s\S]*?)<\/h1>/.exec(html)![1]!);
    const article = nodesOf(html).find((node) => node["@type"] === "Article");
    expect(article?.headline).toBe(h1);
    expect(html).toContain(`datetime=${String(article?.dateModified)}`);
  });

  it("links every comparison from the index, each with Otto's first reason", async () => {
    const html = await renderCompareIndex("en", TEST_ASSETS);
    checkPage(html);
    const words = text(html);
    for (const competitor of COMPETITORS) {
      expect(html).toContain(`href=/compare/${competitor.slug}>`);
      expect(words).toContain(ottoReasons(competitor)[0]!.text);
      expect(words).not.toContain(`Pick ${competitor.name} if`);
    }
  });

  it("is written for every language", async () => {
    for (const locale of ENABLED_LOCALES) {
      expect(
        (await competitorsIn(locale)).map((one) => one.slug),
        locale,
      ).toEqual(COMPETITORS.map((one) => one.slug));
    }
  });

  it("keeps every price and date in German, written the German way, at its own address", async () => {
    const html = await render("rezi", "de");
    const words = text(html);
    expect(words).toMatch(/29\s\$/u);
    expect(words).toContain("geprüft am 22. November 2026");
    expect(words).not.toContain("checked on");
    expect(html).toContain("href=/de/job-match");
    const tags = headTags(html);
    expect(tags).toContainEqual(["canonical", `${ORIGIN}/de/compare/rezi`]);
    expect(tags.filter(([name]) => name?.startsWith("alternate:"))).toHaveLength(
      ENABLED_LOCALES.length + 1,
    );
    expect(tags.find(([name]) => name === "description")![1]!.length).toBeLessThanOrEqual(155);
    const article = nodesOf(html).find((node) => node["@type"] === "Article");
    expect(article).toMatchObject({ inLanguage: "de", dateModified: "2026-11-22" });
  });
});
