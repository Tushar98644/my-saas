import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as dbClient from "@/db/client";
import { getDb } from "@/db/client";
import { resetDb } from "@/features/auth/lib/test-helpers";
import { saveJobs, syncBoards } from "@/features/jobs/lib/feed/store";
import type { RawJob } from "@/features/jobs/lib/feed/parsers";
import { reportMonth } from "@/content/hiring-report";
import { absoluteUrl } from "@/lib/seo/urls";
import { GET as companiesSitemap } from "../../../sitemaps/companies.xml/route";
import { GET as startupSitemap } from "../../../sitemaps/startup-jobs.xml/route";
import { TEST_ASSETS } from "@/lean/assets";
import * as hubRoute from "../startup-jobs/route";
import { GET as reportCsv } from "./data.csv/route";
import * as reportRoute from "./route";

// unstable_cache needs Next's server; here every call reads the database.
vi.mock("@/features/jobs/lib/feed/public-cache", () => ({
  cachedForDay: <Args extends unknown[], Result>(
    _name: string,
    load: (...args: Args) => Promise<Result>,
  ) => load,
}));

const DAY = 24 * 60 * 60 * 1_000;

const job = (id: string, title: string, location: string, remote = false): RawJob => ({
  externalId: id,
  company: "",
  title,
  location,
  remote,
  employmentType: "full_time",
  postedAt: Date.now() - DAY,
  validThrough: null,
  url: `https://jobs.ashbyhq.com/rocket/${id}`,
  text: "Build streaming pipelines.",
});

async function seed() {
  const db = await getDb();
  await syncBoards(db, [
    { ats: "ashby", token: "rocket", company: "Rocket Labs", startup: true, yc: "W24" },
    { ats: "greenhouse", token: "bigco", company: "BigCo" },
  ]);
  await saveJobs(
    db,
    { source: "ashby", board: "rocket" },
    [
      job("1", "Senior Software Engineer", "San Francisco, CA"),
      job("2", "Backend Engineer", "Remote - US", true),
      job("3", "Platform Engineer", "San Francisco, CA"),
      job("4", "Frontend Engineer", "San Francisco, CA"),
      job("5", "Staff Engineer", "San Francisco, CA"),
      job("6", "Product Designer", "San Francisco, CA"),
    ],
    Date.now(),
    { snapshot: true },
  );
  await saveJobs(
    db,
    { source: "greenhouse", board: "bigco" },
    [
      {
        ...job("9", "Data Analyst", "London, UK"),
        url: "https://job-boards.greenhouse.io/bigco/9",
      },
    ],
    Date.now(),
    { snapshot: true },
  );
}

const jsonLd = (html: string) =>
  [...html.matchAll(/<script type=application\/ld\+json>(.*?)<\/script>/g)].map(
    (match) => JSON.parse(match[1]!) as Record<string, unknown>,
  );
const langParams = (lang: string) => ({ params: Promise.resolve({ lang }) });
// A lean page from its route handler, with the built asset names next.config.ts inlines at build time.
async function routePage(
  GET: (request: Request, context: { params: Promise<{ lang: string }> }) => Promise<Response>,
  lang = "en",
) {
  const before = process.env.LEAN_ASSETS;
  process.env.LEAN_ASSETS = JSON.stringify(TEST_ASSETS);
  try {
    const response = await GET(new Request("http://localhost/"), langParams(lang));
    return { status: response.status, html: await response.text() };
  } finally {
    if (before === undefined) delete process.env.LEAN_ASSETS;
    else process.env.LEAN_ASSETS = before;
  }
}
const reportPage = async (lang = "en") => (await routePage(reportRoute.GET, lang)).html;
const hubPage = async (lang = "en") => (await routePage(hubRoute.GET, lang)).html;
const title = (html: string) => /<title>(.*?)<\/title>/.exec(html)?.[1] ?? "";
const description = (html: string) =>
  /<meta name=description content="([^"]*)"/.exec(html)?.[1] ?? "";

describe("the startup hiring report", () => {
  beforeEach(resetDb);

  it("shows the day's startup numbers with their method, a citation and Dataset data", async () => {
    await seed();
    const month = reportMonth(Date.now());
    const html = await reportPage();
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain(month);
    expect(html).toContain("Engineering is the largest role family at startups, with 5 open jobs");
    expect(html).toContain("16.7% of startup jobs are remote, against 0% at the other companies");
    expect(html).toContain("href=/companies/rocket-labs>");
    expect(html).toContain("href=/startup-jobs/engineering>");
    expect(html).toContain("href=/startup-jobs/san-francisco>");
    expect(html).toContain("YC W24");
    expect(html).toContain("id=method");
    expect(html).toContain("The 90-day rule");
    expect(html).toContain(`“Startup hiring report, ${month}”`);
    expect(html).toContain("href=/startup-hiring-report/data.csv");
    expect(html).not.toContain("Data Analyst");
    const nodes = jsonLd(html);
    expect(nodes.map((node) => node["@type"])).toEqual(
      expect.arrayContaining(["BreadcrumbList", "Dataset"]),
    );
    const dataset = nodes.find((node) => node["@type"] === "Dataset");
    expect(dataset).toMatchObject({
      url: absoluteUrl("/startup-hiring-report"),
      isAccessibleForFree: true,
      distribution: [
        {
          encodingFormat: "text/csv",
          contentUrl: absoluteUrl("/startup-hiring-report/data.csv"),
        },
      ],
    });
    expect(String(dataset?.description).length).toBeGreaterThanOrEqual(50);
    expect(title(html)).toEqual(expect.stringContaining(`Startup hiring report: ${month}`));
    expect(html).toContain(`<link rel=canonical href=${absoluteUrl("/startup-hiring-report")}>`);
    expect(description(html)).toMatch(/^6 open jobs at 1 startup on /);
  });

  it("says so, with no numbers, when there are no startup jobs", async () => {
    const html = await reportPage();
    expect(html).toContain("can't be read right now");
    expect(jsonLd(html).map((node) => node["@type"])).not.toContain("Dataset");
  });

  it("serves its tables as CSV in English only", async () => {
    await seed();
    const response = await reportCsv(new Request("http://localhost/"), langParams("en"));
    expect(response.headers.get("content-type")).toBe("text/csv; charset=utf-8");
    expect(response.headers.get("content-disposition")).toMatch(
      /^attachment; filename="startup-hiring-report-\d{4}-\d{2}-\d{2}\.csv"$/,
    );
    const csv = await response.text();
    expect(csv.split("\n")[0]).toBe("as_of,table,group,item,jobs,share_pct");
    expect(csv).toContain(",top_startups,startups,Rocket Labs,6,100\n");
    const spanish = await reportCsv(new Request("http://localhost/"), langParams("es"));
    expect(spanish.status).toBe(404);
  });

  it("is English only: other languages 404 and their startup jobs page doesn't link it", async () => {
    await seed();
    expect(await hubPage()).toContain("href=/startup-hiring-report>");
    for (const lang of ["es", "pt-br", "fr", "de"]) {
      expect((await routePage(reportRoute.GET, lang)).status).toBe(404);
      expect(await hubPage(lang)).not.toContain("startup-hiring-report");
    }
  });

  it("is kept a day and rendered at build time, in English only", async () => {
    expect(reportRoute.dynamic).toBe("force-static");
    expect(reportRoute.revalidate).toBe(86400);
    expect(await reportRoute.generateStaticParams()).toEqual([{ lang: "en" }]);
  });

  it("is in the startup jobs sitemap, in English only", async () => {
    await seed();
    const xml = await (await startupSitemap()).text();
    expect(xml).toContain(`<loc>${absoluteUrl("/startup-hiring-report")}</loc>`);
    expect(xml).not.toContain("/de/startup-hiring-report");
  });
});

describe("the job pages kept a day", () => {
  beforeEach(resetDb);

  it("throw when a read fails, so the one kept is never an empty page, file or sitemap", async () => {
    await seed();
    const down = vi.spyOn(dbClient, "getDb").mockRejectedValue(new Error("db down"));
    try {
      await expect(reportPage()).rejects.toThrow("the read failed");
      await expect(reportCsv(new Request("http://localhost/"), langParams("en"))).rejects.toThrow(
        "the read failed",
      );
      await expect(hubPage()).rejects.toThrow("the read failed");
      await expect(startupSitemap()).rejects.toThrow("the read failed");
      await expect(companiesSitemap()).rejects.toThrow("the read failed");
    } finally {
      down.mockRestore();
    }
  });

  it("show their empty state when a read fails during `next build`, so the build goes on", async () => {
    await seed();
    vi.stubEnv("NEXT_PHASE", PHASE_PRODUCTION_BUILD);
    const down = vi.spyOn(dbClient, "getDb").mockRejectedValue(new Error("db down"));
    try {
      const report = await reportPage();
      expect(report).toContain("can't be read right now");
      expect(report).not.toContain("data.csv");
      expect(jsonLd(report).map((node) => node["@type"])).not.toContain("Dataset");
      expect(description(report)).toMatch(/^Open startup jobs by role, city/);
      // A 404 is the one failed status the build keeps; any other would leave the file uncached all deploy.
      const csv = await reportCsv(new Request("http://localhost/"), langParams("en"));
      expect(csv.status).toBe(404);
      const hub = await hubPage();
      expect(hub).toContain(
        "Open jobs at startups, read every day from each startup's own job board.",
      );
      expect(hub).not.toContain("Senior Software Engineer");
      const startup = await (await startupSitemap()).text();
      expect(startup).toContain(`<loc>${absoluteUrl("/startup-jobs")}</loc>`);
      expect(startup).not.toContain("/startup-jobs/engineering");
      const companies = await (await companiesSitemap()).text();
      expect(companies).toContain(`<loc>${absoluteUrl("/companies")}</loc>`);
      expect(companies).not.toContain("/companies/rocket-labs");
    } finally {
      down.mockRestore();
      vi.unstubAllEnvs();
    }
  });
});
