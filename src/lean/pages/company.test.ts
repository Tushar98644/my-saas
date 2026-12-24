import { describe, expect, it, vi } from "vitest";
import { ENABLED_LOCALES, type Locale } from "@/i18n/config";
import { localizedPath } from "@/i18n/pages";
import type { CompanyPageData } from "@/features/jobs/lib/companies/company-pages";
import { TEST_ASSETS } from "@/lean/assets";
import companyRow from "@/lean/fixtures/company.json";
import { atsGuideIn, renderAtsGuide } from "./ats";
import { renderCompany } from "./company";

vi.mock("@/content/kept", () => import("@/content/kept-all"));

const ROW = companyRow as CompanyPageData;
const [JOB] = ROW.detail.jobs;
const acme = (jobs: number, listed = ROW.detail.jobs): CompanyPageData => ({
  ...ROW,
  slug: "acme",
  jobs,
  detail: { ...ROW.detail, jobs: listed },
});
const count = (html: string, part: RegExp) => html.match(part)?.length ?? 0;

describe("a company's page", () => {
  it("opens each job, all of them and Pro in the live view, in every language", async () => {
    for (const locale of ENABLED_LOCALES) {
      const html = await renderCompany(locale, acme(ROW.detail.jobs.length + 5), TEST_ASSETS);
      const view = localizedPath(locale, "/company/acme");
      const own = ROW.detail.jobs.filter(({ source }) => source !== "remoteok");
      for (const { id } of own)
        expect(html).toMatch(
          new RegExp(`<a href="?${view}\\?job=${id}"? rel="?nofollow"? data-j=`),
        );
      expect(count(html, new RegExp(`<a href="?${view}"? rel="?nofollow"?>`, "g"))).toBe(1);
      expect(count(html, new RegExp(`href="?${view}\\?pro=week"? rel="?nofollow`, "g"))).toBe(1);
      expect(html).not.toContain("&lt;link>");
    }
  });

  it("links the live view when every job is already listed, and not when there is none", async () => {
    const all = await renderCompany("en", acme(1, [JOB!]), TEST_ASSETS);
    expect(all).toContain("See these jobs with their pay and level</a>");
    const none = await renderCompany("en", acme(0, []), TEST_ASSETS);
    expect(none).not.toContain("/company/acme");
    expect(none).not.toContain("Open a job above");
  });

  const FULL: CompanyPageData = {
    ...ROW,
    slug: "acme",
    name: "Acme, Inc.",
    jobs: 90,
    remote: 34,
    hybrid: 1,
    built: "2026-12-24",
    detail: {
      ...ROW.detail,
      levels: [
        { key: "intern", n: 1 },
        { key: "senior", n: 40 },
      ],
      countries: ["CA", "US", "IN", "DE", "FR"].map((key, i) => ({ key, n: 40 - i })),
      remoteIn: [{ key: "US", n: 34 }],
      newWeek: 12,
      pay: {
        currency: "USD",
        per: "year",
        n: 34,
        median: 152_400,
        p25: 120_000,
        p75: 185_000,
        levels: [
          { key: "mid", n: 9, median: 130_000 },
          { key: "senior", n: 25, median: 171_000 },
        ],
      },
    },
  };
  const titleOf = (html: string) => /<title>([^<]*)<\/title>/.exec(html)![1]!;
  const descriptionOf = (html: string) =>
    /<meta name="?description"? content="([^"]*)"/.exec(html)![1]!;

  it("says what its own open jobs say: pay, levels, countries, remote and what is new", async () => {
    const html = await renderCompany("en", FULL, TEST_ASSETS);
    for (const text of [
      " · 12 new jobs in the 7 days before",
      "How much does Acme pay?",
      "The usual pay is $152K a year. Half of the jobs fall between $120K and $185K. Counted from 34 open jobs that post their pay.",
      "Senior<span>$171K a year</span>",
      "By country: Canada (40), United States (39), India (38) and 2 more.",
      "Yes. 34 of its 90 open jobs are remote (38%). 1 is hybrid. Countries the remote jobs name: United States.",
      "Yes. Open right now: 1 internship.",
      "How to apply to Acme on Workday",
    ])
      expect(html).toContain(text);
    expect(html).not.toContain("FAQPage");
  });

  const DAY = "<time datetime=2026-12-24>Dec 24, 2026</time>";
  const bare = async (row: CompanyPageData, locale: Locale = "en") =>
    (await renderCompany(locale, row, TEST_ASSETS)).replace(/="([^"\s<>]+)"/g, "=$1");
  const lede = async (row: CompanyPageData, locale: Locale = "en") =>
    /<h1>[^<]*<\/h1><\/div><p>([\s\S]*?)<\/p>/.exec(await bare(row, locale))![1]!;

  it("answers whether the company is hiring in its first sentence, with the day and our name", async () => {
    expect(await lede(FULL)).toBe(
      `Yes, Acme is hiring: 90 open jobs as of ${DAY}, counted by Otto Sensei. They are read every day from the company's own careers page.`,
    );
    expect(await lede({ ...FULL, jobs: 1, sources: ["workday", "remoteok"] })).toBe(
      `Yes, Acme is hiring: 1 open job as of ${DAY}, counted by Otto Sensei. It is read every day from the company's careers page and public job boards.`,
    );
    expect(await lede(FULL, "de")).toMatch(
      /^Ja, Acme stellt ein: 90 offene Stellen, Stand <time datetime=2026-12-24>[^<]+<\/time>, gezählt von Otto Sensei\. /,
    );
    expect(await lede(FULL, "pt-BR")).toMatch(
      /: 90 vagas abertas, contadas pelo Otto Sensei em <time datetime=2026-12-24>[^<]+<\/time>\. /,
    );
    expect(descriptionOf(await renderCompany("en", FULL, TEST_ASSETS))).toMatch(
      /^Yes, Acme is hiring: 90 open jobs, counted by Otto Sensei\. /,
    );
  });

  it("says a company without open jobs has none, with the day and our name", async () => {
    const none = { ...FULL, jobs: 0, remote: 0, hybrid: 0, detail: { ...FULL.detail, jobs: [] } };
    expect(await lede(none)).toBe(`Acme has no open jobs as of ${DAY}, by Otto Sensei's count.`);
    const html = await renderCompany("en", none, TEST_ASSETS);
    expect(descriptionOf(html)).toBe("Acme had no open jobs when Otto Sensei last counted.");
    expect(html).not.toContain("Is Acme hiring?");
  });

  it("asks and answers the two questions people put to an assistant, and prints no day it doesn't have", async () => {
    const html = await bare(FULL);
    for (const text of [
      `<summary>Is Acme hiring?</summary><p>Yes, Acme is hiring: 90 open jobs as of ${DAY}, counted by Otto Sensei.</p>`,
      `<summary>How many open jobs does Acme have?</summary><p>Acme has 90 open jobs as of ${DAY}, counted by Otto Sensei.</p>`,
    ])
      expect(html).toContain(text);
    const undated = await renderCompany("en", acme(9), TEST_ASSETS);
    expect(await lede(acme(9))).toMatch(
      /^Yes, PwC is hiring: 9 open jobs, counted by Otto Sensei\. /,
    );
    for (const text of ["<time", "{date}", "Is PwC hiring?"]) expect(undated).not.toContain(text);
  });

  it("links the extension where it fills the company's hiring system, and nowhere else", async () => {
    const card = async (row: CompanyPageData, locale: "en" | "de" = "en") =>
      /id=apply-title[\s\S]*?<\/section>/.exec(await bare(row, locale))![0];
    expect(await card(FULL)).toContain(
      "On Pro, <a href=/chrome-extension>Otto for Chrome</a> fills in Workday applications from your resume.",
    );
    expect(await card(FULL, "de")).toContain("<a href=/de/chrome-extension>Otto für Chrome</a>");
    const other = await card({ ...FULL, source: "workable", sources: ["workable"] });
    expect(other).toContain("on Workable");
    expect(other).not.toContain("chrome-extension");
  });

  it("leaves out each line it has no fact for, as on a row from before they were read", async () => {
    const html = await renderCompany("en", { ...ROW, source: "remoteok" }, TEST_ASSETS);
    for (const id of ["pay-title", "By country", "internships", "new jobs in the 7 days"])
      expect(html).not.toContain(id);
    expect(html).toContain("How to apply to PwC jobs");
    expect(html).toContain("Not right now. None of its open jobs says it is remote.");
  });

  it("leaves out a number that says nothing, and names the city with the most jobs", async () => {
    const numbers = async (row: CompanyPageData) =>
      /<dl[^>]*>([\s\S]*?)<\/dl>/
        .exec(await renderCompany("en", row, TEST_ASSETS))![1]!
        .replace(/<[^>]+>/g, "|");
    const small = await numbers({ ...FULL, jobs: 90, remote: 0, hybrid: 0, city: null });
    for (const label of ["Open jobs", "Main city", "New in 7 days"]) expect(small).toContain(label);
    expect(small).toContain(ROW.detail.cities[0]!.name);
    for (const label of ["Remote", "Hybrid", "None"]) expect(small).not.toContain(label);
    expect(await numbers(FULL)).toContain("38%");
  });

  it("shows the visa pages' line, with its link, on the English page alone", async () => {
    const visa = { path: "/visa-sponsors/acme", text: "Acme is on the UK register." };
    const page = (locale: "en" | "de") => renderCompany(locale, FULL, TEST_ASSETS, { visa });
    const html = await page("en");
    expect(html).toContain("Does Acme sponsor visas?");
    expect(html).toContain(visa.text);
    expect(html).toMatch(/<a href="?\/visa-sponsors\/acme"?>/);
    expect(await page("de")).not.toContain("visa-sponsors/acme");
  });

  const ABOUT = {
    summary: "Irish-American payment technology company",
    website: "https://www.acme.com/",
    founded: 2010,
    hq: "Dublin, Ireland",
    industry: "Financial services",
    size: "1001-5000",
  };

  it("says what the company does, with its website and facts, each only when we know it", async () => {
    const html = await renderCompany("en", FULL, TEST_ASSETS, { about: ABOUT });
    expect(html).toContain("<b>Irish-American payment technology company.</b> Yes, Acme is hiring");
    expect(html).toMatch(
      /<a href="?https:\/\/www\.acme\.com\/"? target="?_blank"? rel="noopener noreferrer nofollow"[^>]*>acme\.com<\/a>/,
    );
    for (const text of ["About Acme</h2>", "2010", "Dublin, Ireland", "1,001–5,000"])
      expect(html).toContain(text);
    const german = await renderCompany("de", FULL, TEST_ASSETS, { about: ABOUT });
    expect(german).toMatch(/<b lang="?en"?>Irish-American/);
    expect(german).toMatch(/<dt>Hauptsitz(<\/dt>)?<dd>Dublin/);
    expect(descriptionOf(german)).not.toContain("Irish");
    const some = await renderCompany("en", FULL, TEST_ASSETS, { about: { founded: 2010 } });
    expect(count(some, /<dt>Founded/g)).toBe(1);
    expect(some).not.toContain("Head office");
    expect(await renderCompany("en", FULL, TEST_ASSETS)).not.toContain("about-title");
  });

  it("puts what the company does in the search description only while it fits", async () => {
    const described = async (summary: string) =>
      descriptionOf(await renderCompany("en", FULL, TEST_ASSETS, { about: { summary } }));
    expect(await described(ABOUT.summary)).toContain(" Irish-American payment technology company.");
    const long = await described("A maker of many things ".repeat(6));
    expect(long).not.toContain("A maker");
    expect(long.length).toBeLessThanOrEqual(155);
  });

  it("prints a job's pay and level when its post says them, and rows from before without", async () => {
    const listed = (title: string, facts: Partial<typeof JOB>) => ({
      ...JOB!,
      title,
      location: "Leeds",
      remote: false,
      ...facts,
    });
    const rows = async (locale: "en" | "de") =>
      renderCompany(
        locale,
        acme(5, [
          listed("Designer", { level: "mid", pay: "USDy140000-182500" }),
          listed("Senior Engineer", { level: "senior", pay: "GBPh21.5" }),
          listed("Analyst", { pay: "EURm4000f" }),
          listed("Clerk", {}),
        ]),
        TEST_ASSETS,
      );
    const html = await rows("en");
    for (const row of [
      "<p><b>$140K–$183K</b> · Mid-level · Leeds</p>",
      "<p><b>£21.50 an hour</b> · Leeds</p>",
      "<p><b>From €4K a month</b> · Leeds</p>",
      "<p>Leeds</p>",
    ])
      expect(html).toContain(row);
    expect(await rows("de")).toContain("pro Stunde</b> · Leeds</p>");
  });

  it("leads its title with the company's careers, and keeps it and the description short", async () => {
    const startup: CompanyPageData = { ...FULL, jobs: 60, source: "ashby", sources: ["ashby"] };
    expect(titleOf(await renderCompany("en", FULL, TEST_ASSETS))).toBe(
      "Acme careers: 90 open jobs on Workday · Otto Sensei",
    );
    expect(titleOf(await renderCompany("en", startup, TEST_ASSETS))).toBe(
      "Acme careers: 60 open jobs, usual pay $152K · Otto Sensei",
    );
    expect(titleOf(await renderCompany("en", { ...startup, jobs: 90 }, TEST_ASSETS))).toBe(
      "Acme careers: 90 open jobs · Otto Sensei",
    );
    for (const locale of ENABLED_LOCALES)
      for (const name of ["Acme", "Vertex Pharmaceuticals", "New York Presbyterian"])
        for (const row of [FULL, startup]) {
          const html = await renderCompany(locale, { ...row, name }, TEST_ASSETS);
          expect(titleOf(html).length, titleOf(html)).toBeLessThanOrEqual(60);
          expect(descriptionOf(html).length, descriptionOf(html)).toBeLessThanOrEqual(155);
          expect(html).not.toMatch(/\{\w+\}/);
        }
  });

  it("is the same bytes for the same jobs", async () => {
    const [one, two] = await Promise.all(
      [1, 2].map(() => renderCompany("en", acme(9), TEST_ASSETS)),
    );
    expect(one).toBe(two);
  });
});

describe("a hiring system's guide", () => {
  it("links the extension from the side card of a system it fills, and of no other", async () => {
    const side = async (id: "workday" | "icims", locale: Locale = "en") =>
      /side-cta-title[\s\S]*?<\/p>/
        .exec(await renderAtsGuide(locale, await atsGuideIn(locale, id), TEST_ASSETS))![0]
        .replace(/="([^"\s<>]+)"/g, "=$1");
    expect(await side("workday")).toContain(
      "On Pro, <a href=/chrome-extension>Otto for Chrome</a> fills in Workday applications from your resume.",
    );
    expect(await side("workday", "fr")).toContain(
      "<a href=/fr/chrome-extension>Otto pour Chrome</a>",
    );
    expect(await side("icims")).not.toContain("chrome-extension");
  });
});
