import { sql } from "drizzle-orm";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as dbClient from "@/db/client";
import { setRootLang } from "@/i18n/testing";
import { resetDb } from "@/lib/auth/test-helpers";
import { buildCompanyPages } from "@/lib/job-feed/company-pages";
import { saveJobs, syncBoards } from "@/lib/job-feed/store";
import type { RawJob } from "@/lib/job-feed/parsers";
import { absoluteUrl } from "@/lib/seo/urls";
import { GET as companiesSitemap } from "../../../sitemaps/companies.xml/route";
import { GET as sitemapIndex } from "../../../sitemaps/index.xml/route";
import { GET as startupSitemap } from "../../../sitemaps/startup-jobs.xml/route";
import { TEST_ASSETS } from "@/lean/assets";
import * as companyRoute from "../companies/[slug]/route";
import CompaniesPage, { generateMetadata as companiesMetadata } from "../companies/page";
import FacetPage, { generateMetadata as facetMetadata } from "./[facet]/page";
import StartupJobsPage, { generateMetadata as hubMetadata } from "./page";

// unstable_cache needs Next's server; here every call reads the database.
vi.mock("@/lib/job-feed/public-cache", () => ({
  cachedForDay: <Args extends unknown[], Result>(
    _name: string,
    load: (...args: Args) => Promise<Result>,
  ) => load,
}));

const DAY = 24 * 60 * 60 * 1_000;
const POST_TEXT = "Build streaming pipelines in Rust and Kafka.";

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
  text: POST_TEXT,
});

async function seed() {
  const db = await dbClient.getDb();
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
      job("5", "Staff Engineer", "San Francisco, CA, Hybrid"),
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

const params = <K extends string>(key: K, value: string) =>
  ({ params: Promise.resolve({ [key]: value }) }) as { params: Promise<Record<K, string>> };
// A company page from its route handler (lean HTML), in a language.
async function companyPage(slug: string, lang = "en") {
  // next.config.ts inlines the built names at build time; here they stand in.
  const before = process.env.LEAN_ASSETS;
  process.env.LEAN_ASSETS = JSON.stringify(TEST_ASSETS);
  try {
    const response = await companyRoute.GET(
      new Request(`https://otto.test/${lang}/companies/${slug}`),
      {
        params: Promise.resolve({ lang, slug }),
      },
    );
    return { status: response.status, headers: response.headers, html: await response.text() };
  } finally {
    if (before === undefined) delete process.env.LEAN_ASSETS;
    else process.env.LEAN_ASSETS = before;
  }
}
const leanJsonLd = (html: string) =>
  [...html.matchAll(/<script type=application\/ld\+json>(.*?)<\/script>/g)].map(
    (match) => JSON.parse(match[1]!) as Record<string, unknown>,
  );
const jsonLd = (html: string) =>
  [...html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map(
    (match) => JSON.parse(match[1]!) as Record<string, unknown>,
  );

describe("the startup jobs pages", () => {
  beforeEach(resetDb);
  afterEach(() => setRootLang("en"));

  it("lists startup jobs only, linking each original post as a followed link, never its text", async () => {
    await seed();
    const html = renderToStaticMarkup(await StartupJobsPage());
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toMatch(
      /<a href="https:\/\/jobs\.ashbyhq\.com\/rocket\/1" target="_blank" rel="noopener"[^>]*>Senior Software Engineer/,
    );
    expect(html).not.toContain("nofollow");
    expect(html).not.toContain("Data Analyst");
    expect(html).not.toContain(POST_TEXT);
    expect(html).toContain("via Ashby");
    expect(html).toContain("YC W24");
    expect(html).toContain('href="/companies/rocket-labs"');
    expect(html).toContain('href="/startup-jobs/engineering"');
    expect(html).toContain('href="/startup-jobs/san-francisco"');
    const types = jsonLd(html).map((node) => node["@type"]);
    expect(types).toContain("BreadcrumbList");
    expect(types).not.toContain("ItemList");
    expect(types).not.toContain("JobPosting");
    const metadata = await hubMetadata();
    expect(metadata.alternates?.canonical).toBe("/startup-jobs");
    expect(metadata.description).toMatch(/^6 open jobs at startups/);
    expect(metadata.robots).toBeUndefined();
  });

  it("indexes every facet with an open job and keeps an empty one out of search", async () => {
    await seed();
    const engineering = await facetMetadata(params("facet", "engineering"));
    expect(engineering.title).toBe("Engineering jobs at startups");
    expect(engineering.robots).toBeUndefined();
    const html = renderToStaticMarkup(await FacetPage(params("facet", "engineering")));
    expect(html).toContain("Backend Engineer");
    expect(html).not.toContain("Product Designer");
    const design = await facetMetadata(params("facet", "design"));
    expect(design.robots).toBeUndefined();
    const legal = await facetMetadata(params("facet", "legal"));
    expect(legal.robots).toEqual({ index: false, follow: true });
    const city = await facetMetadata(params("facet", "san-francisco"));
    expect(city.title).toBe("Startup jobs in San Francisco");
    await expect(FacetPage(params("facet", "nowhere"))).rejects.toThrow();
  });

  it("reads in Spanish under its own canonical and every language's alternate", async () => {
    await seed();
    setRootLang("es");
    const metadata = await facetMetadata(params("facet", "engineering"));
    expect(metadata.title).toBe("Empleos de Ingeniería en startups");
    expect(metadata.alternates?.canonical).toBe("/es/startup-jobs/engineering");
    expect(metadata.alternates?.languages).toMatchObject({
      en: "/startup-jobs/engineering",
      de: "/de/startup-jobs/engineering",
      "x-default": "/startup-jobs/engineering",
    });
    const html = renderToStaticMarkup(await StartupJobsPage());
    expect(html).toContain("vía Ashby");
    expect(html).toContain('href="/es/companies/rocket-labs"');
  });
});

describe("the company pages", () => {
  beforeEach(resetDb);
  afterEach(() => setRootLang("en"));

  it("lists every company with open jobs, startups first, with the hiring system linked to its guide", async () => {
    await seed();
    const html = renderToStaticMarkup(await CompaniesPage());
    expect(html).toContain("Startups hiring now");
    expect(html).toContain('href="/companies/rocket-labs"');
    expect(html).toContain('href="/companies/bigco"');
    expect(html).toContain('href="/ats/ashby"');
  });

  it("explains how to apply from the day's row, with Organization data, for search in every language", async () => {
    await seed();
    const db = await dbClient.getDb();
    await buildCompanyPages(db, Date.now());
    // The row alone is enough: the page never reads the jobs themselves.
    await db.execute(sql`delete from public.listings`);
    const { status, headers, html } = await companyPage("rocket-labs");
    expect(status).toBe(200);
    expect(headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(headers.get("x-robots-tag")).toBeNull();
    expect(html).toContain("How to apply to Rocket Labs jobs");
    expect(html).toContain("Rocket Labs takes applications through Ashby, its hiring system.");
    expect(html).toContain("Most of them are in San Francisco.");
    expect(html).toContain("href=/ats/ashby>");
    expect(html).toContain("href=https://jobs.ashbyhq.com/rocket ");
    expect(html).toContain("Y Combinator W24");
    expect(html).toMatch(
      /<a href=https:\/\/jobs\.ashbyhq\.com\/rocket\/\w+ target=_blank rel=noopener /,
    );
    expect(html).not.toContain("nofollow");
    expect(html).not.toContain(POST_TEXT);
    const organization = leanJsonLd(html).find((node) => node["@type"] === "Organization");
    expect(organization).toMatchObject({
      name: "Rocket Labs",
      sameAs: ["https://jobs.ashbyhq.com/rocket"],
    });
    expect(html).toContain("<title>Rocket Labs jobs: how to apply · Otto Sensei</title>");
    expect(html).not.toContain("<meta name=robots");
    expect(html).toMatch(/hreflang=de href=\S+\/de\/companies\/rocket-labs>/);
    expect(html).toMatch(/hreflang=x-default href=\S+\/companies\/rocket-labs>/);
    const de = await companyPage("rocket-labs", "de");
    expect(de.status).toBe(200);
    expect(de.html).toMatch(/<html lang=de>/);
    const big = await companyPage("bigco");
    expect(big.html).not.toContain("<meta name=robots");
  });

  it("is a lean 404, kept out of search, for a slug no company has, once the rows are built", async () => {
    await seed();
    await buildCompanyPages(await dbClient.getDb(), Date.now());
    const missing = await companyPage("no-such-company");
    expect(missing.status).toBe(404);
    expect(missing.headers.get("x-robots-tag")).toBe("noindex");
    expect(missing.html).toContain("Page not found");
    expect((await companyPage("rocket-labs", "xx")).status).toBe(404);
  });

  it("reads a company with no row live, before the first build and when it is new since the last", async () => {
    await seed();
    const live = async () => {
      const { html } = await companyPage("rocket-labs");
      expect(html).toContain("Rocket Labs takes applications through Ashby, its hiring system.");
      expect(html).toContain("Most of them are in San Francisco.");
      expect(html).toContain("Y Combinator W24");
    };
    await live();
    expect((await companyPage("no-such-company")).status).toBe(404);
    // Built, then its row gone (a build that stopped part-way, or a company new since it): never a 404.
    const db = await dbClient.getDb();
    await buildCompanyPages(db, Date.now());
    await db.execute(sql`delete from public.public_company_pages where slug = 'rocket-labs'`);
    await live();
  });

  it("is kept 3 days as one ISR entry per address, rendered on its first visit", () => {
    expect(companyRoute.dynamic).toBe("force-static");
    expect(companyRoute.revalidate).toBe(259200);
    expect(companyRoute.generateStaticParams()).toEqual([]);
  });

  it("throws when a read fails, so the page kept for a day is never an empty one or a 404", async () => {
    await seed();
    await buildCompanyPages(await dbClient.getDb(), Date.now());
    const down = vi.spyOn(dbClient, "getDb").mockRejectedValue(new Error("db down"));
    try {
      await expect(companyPage("rocket-labs")).rejects.toThrow("the read failed");
      await expect(FacetPage(params("facet", "engineering"))).rejects.toThrow("the read failed");
      await expect(CompaniesPage()).rejects.toThrow("the read failed");
    } finally {
      down.mockRestore();
    }
  });

  it("lists no company when a read fails during `next build`, so the build goes on", async () => {
    await seed();
    vi.stubEnv("NEXT_PHASE", PHASE_PRODUCTION_BUILD);
    const down = vi.spyOn(dbClient, "getDb").mockRejectedValue(new Error("db down"));
    try {
      const html = renderToStaticMarkup(await CompaniesPage());
      expect(html).toContain(
        "Companies with open jobs on their own careers pages, read every day.",
      );
      expect(html).not.toContain("Rocket Labs");
      expect((await companiesMetadata()).description).toMatch(/^0 companies with open jobs/);
      expect((await hubMetadata()).description).toMatch(/^Open jobs at startups, from each/);
    } finally {
      down.mockRestore();
      vi.unstubAllEnvs();
    }
  });
});

describe("the job sitemaps", () => {
  beforeEach(resetDb);

  it("list every startup page and company with an open job, in every language", async () => {
    await seed();
    const startup = await (await startupSitemap()).text();
    expect(startup).toContain(`<loc>${absoluteUrl("/startup-jobs")}</loc>`);
    expect(startup).toContain(`<loc>${absoluteUrl("/startup-jobs/engineering")}</loc>`);
    expect(startup).toContain(`<loc>${absoluteUrl("/de/startup-jobs/engineering")}</loc>`);
    expect(startup).toContain(`hreflang="x-default" href="${absoluteUrl("/startup-jobs")}"`);
    expect(startup).toContain(`<loc>${absoluteUrl("/startup-jobs/design")}</loc>`);
    expect(startup).not.toContain("/startup-jobs/legal<");
    const companies = await (await companiesSitemap()).text();
    expect(companies).toContain(`<loc>${absoluteUrl("/companies/rocket-labs")}</loc>`);
    expect(companies).toContain(`<loc>${absoluteUrl("/fr/companies")}</loc>`);
    expect(companies).toContain(`<loc>${absoluteUrl("/fr/companies/rocket-labs")}</loc>`);
    expect(companies).toContain(`<loc>${absoluteUrl("/companies/bigco")}</loc>`);
    expect(companies).not.toContain(
      `hreflang="fr" href="${absoluteUrl("/fr/companies/rocket-labs")}"`,
    );
    const index = await sitemapIndex().text();
    expect(index).toContain(`<loc>${absoluteUrl("/sitemaps/companies.xml")}</loc>`);
    expect(index).toContain(`<loc>${absoluteUrl("/sitemap.xml")}</loc>`);
  });
});
