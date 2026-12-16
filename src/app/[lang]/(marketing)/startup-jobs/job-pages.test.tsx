import { sql } from "drizzle-orm";
import { PHASE_PRODUCTION_BUILD } from "next/constants";
import { beforeEach, describe, expect, it, vi } from "vitest";
import * as dbClient from "@/db/client";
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
import * as letterRoute from "../companies/a-z/[letter]/route";
import * as systemRoute from "../companies/ats/[system]/route";
import * as companiesRoute from "../companies/route";
import * as facetRoute from "./[facet]/route";
import * as hubRoute from "./route";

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

// A lean page from its route handler, as Next calls it: the address's params, the built asset names (next.config.ts
// inlines them at build time; here they stand in).
async function routePage<P extends Record<string, string>>(
  GET: (request: Request, context: { params: Promise<P> }) => Promise<Response>,
  params: P,
) {
  const before = process.env.LEAN_ASSETS;
  process.env.LEAN_ASSETS = JSON.stringify(TEST_ASSETS);
  try {
    const response = await GET(new Request("https://otto.test/"), {
      params: Promise.resolve(params),
    });
    return { status: response.status, headers: response.headers, html: await response.text() };
  } finally {
    if (before === undefined) delete process.env.LEAN_ASSETS;
    else process.env.LEAN_ASSETS = before;
  }
}
const companyPage = (slug: string, lang = "en") => routePage(companyRoute.GET, { lang, slug });
const letterPage = (letter: string, lang = "en") => routePage(letterRoute.GET, { lang, letter });
const systemPage = (system: string, lang = "en") => routePage(systemRoute.GET, { lang, system });
const hubPage = (lang = "en") => routePage(hubRoute.GET, { lang });
const facetPage = (facet: string, lang = "en") => routePage(facetRoute.GET, { lang, facet });
const companiesPage = (lang = "en") => routePage(companiesRoute.GET, { lang });
const description = (html: string) =>
  /<meta name=description content="([^"]*)"/.exec(html)?.[1] ?? "";
const leanJsonLd = (html: string) =>
  [...html.matchAll(/<script type=application\/ld\+json>(.*?)<\/script>/g)].map(
    (match) => JSON.parse(match[1]!) as Record<string, unknown>,
  );

describe("the startup jobs pages", () => {
  beforeEach(resetDb);

  it("lists startup jobs only, linking each original post as a followed link, never its text", async () => {
    await seed();
    const { status, headers, html } = await hubPage();
    expect(status).toBe(200);
    expect(headers.get("content-type")).toBe("text/html; charset=utf-8");
    expect(headers.get("x-robots-tag")).toBeNull();
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toMatch(
      /<a href=https:\/\/jobs\.ashbyhq\.com\/rocket\/1 target=_blank rel=noopener[^>]*>Senior Software Engineer/,
    );
    expect(html).not.toContain("nofollow");
    expect(html).not.toContain("Data Analyst");
    expect(html).not.toContain(POST_TEXT);
    expect(html).toContain("via Ashby");
    expect(html).toContain("YC W24");
    expect(html).toContain("href=/companies/rocket-labs>");
    expect(html).toContain("href=/startup-jobs/engineering>");
    expect(html).toContain("href=/startup-jobs/san-francisco>");
    const types = leanJsonLd(html).map((node) => node["@type"]);
    expect(types).toEqual(["BreadcrumbList"]);
    expect(html).toContain(`<link rel=canonical href=${absoluteUrl("/startup-jobs")}>`);
    expect(description(html)).toMatch(/^6 open jobs at startups/);
    expect(html).not.toContain("<meta name=robots");
  });

  it("indexes every facet with an open job and keeps an empty one out of search", async () => {
    await seed();
    const engineering = await facetPage("engineering");
    expect(engineering.status).toBe(200);
    expect(engineering.html).toContain("<title>Engineering jobs at startups · Otto Sensei</title>");
    expect(engineering.html).not.toContain("<meta name=robots");
    expect(engineering.html).toContain("Backend Engineer");
    expect(engineering.html).not.toContain("Product Designer");
    expect((await facetPage("design")).html).not.toContain("<meta name=robots");
    const legal = await facetPage("legal");
    expect(legal.status).toBe(200);
    expect(legal.headers.get("x-robots-tag")).toBe("noindex");
    expect(legal.html).toContain('<meta name=robots content="noindex, follow">');
    expect((await facetPage("san-francisco")).html).toContain(
      "<title>Startup jobs in San Francisco · Otto Sensei</title>",
    );
    const nowhere = await facetPage("nowhere");
    expect(nowhere.status).toBe(404);
    expect(nowhere.headers.get("x-robots-tag")).toBe("noindex");
  });

  it("reads in Spanish under its own canonical and every language's alternate", async () => {
    await seed();
    const { html } = await facetPage("engineering", "es");
    expect(html).toContain("<title>Empleos de Ingeniería en startups · Otto Sensei</title>");
    expect(html).toMatch(/<link rel=canonical href=\S+\/es\/startup-jobs\/engineering>/);
    expect(html).toMatch(/hreflang=en href=\S+\/startup-jobs\/engineering>/);
    expect(html).toMatch(/hreflang=de href=\S+\/de\/startup-jobs\/engineering>/);
    expect(html).toMatch(/hreflang=x-default href=\S+\/startup-jobs\/engineering>/);
    const hub = (await hubPage("es")).html;
    expect(hub).toContain("vía Ashby");
    expect(hub).toContain("href=/es/companies/rocket-labs>");
  });

  it("are kept a day, the hubs rendered at build time in each language and facets on their first visit", async () => {
    for (const route of [hubRoute, facetRoute, companiesRoute]) {
      expect(route.dynamic).toBe("force-static");
      expect(route.revalidate).toBe(86400);
    }
    expect(facetRoute.generateStaticParams()).toEqual([]);
    expect(await hubRoute.generateStaticParams()).toEqual(
      ["en", "es", "pt-br", "fr", "de"].map((lang) => ({ lang })),
    );
  });
});

describe("the company pages", () => {
  beforeEach(resetDb);

  it("lists every company with open jobs, startups first, with the hiring system linked to its guide", async () => {
    await seed();
    const { status, html } = await companiesPage();
    expect(status).toBe(200);
    expect(html).toContain("Startups hiring now");
    expect(html).toContain("href=/companies/rocket-labs>");
    expect(html).toContain("href=/companies/bigco>");
    expect(html).toContain("href=/ats/ashby>");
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
    expect(html).toMatch(
      /<title>Rocket Labs careers: 6 open jobs \([A-Z][a-z]{2} 20\d\d\) · Otto Sensei<\/title>/,
    );
    expect(description(html)).toContain("Apply on Ashby:");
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

  it("is kept 3 days by the CDN, not ISR, so a visit after a deploy costs no ISR write", async () => {
    const config = companyRoute as Record<string, unknown>;
    expect(config.dynamic).toBeUndefined();
    expect(config.revalidate).toBeUndefined();
    expect(config.generateStaticParams).toBeUndefined();
    await seed();
    await buildCompanyPages(await dbClient.getDb(), Date.now());
    const found = await companyPage("rocket-labs");
    expect(found.status).toBe(200);
    expect(found.headers.get("cache-control")).toBe(
      "public, max-age=3600, s-maxage=259200, stale-while-revalidate=86400",
    );
    const missing = await companyPage("no-such-company");
    expect(missing.status).toBe(404);
    expect(missing.headers.get("cache-control")).toBe("public, max-age=3600, s-maxage=86400");
  });

  it("throws when a read fails, so the page kept for a day is never an empty one or a 404", async () => {
    await seed();
    await buildCompanyPages(await dbClient.getDb(), Date.now());
    const down = vi.spyOn(dbClient, "getDb").mockRejectedValue(new Error("db down"));
    try {
      await expect(companyPage("rocket-labs")).rejects.toThrow("the read failed");
      await expect(hubPage()).rejects.toThrow("the read failed");
      await expect(facetPage("engineering")).rejects.toThrow("the read failed");
      await expect(companiesPage()).rejects.toThrow("the read failed");
    } finally {
      down.mockRestore();
    }
  });

  it("lists no company when a read fails during `next build`, so the build goes on", async () => {
    await seed();
    vi.stubEnv("NEXT_PHASE", PHASE_PRODUCTION_BUILD);
    const down = vi.spyOn(dbClient, "getDb").mockRejectedValue(new Error("db down"));
    try {
      const { html } = await companiesPage();
      expect(html).toContain(
        "Companies with open jobs on their own careers pages, read every day.",
      );
      expect(html).not.toContain("Rocket Labs");
      expect(description(html)).toMatch(/^0 companies with open jobs/);
      expect(description((await hubPage()).html)).toMatch(/^Open jobs at startups, from each/);
    } finally {
      down.mockRestore();
      vi.unstubAllEnvs();
    }
  });
});

describe("the A to Z directory and the hiring-system lists", () => {
  beforeEach(resetDb);

  it("link every company with an open job by its letter, kept a day by the CDN and never by ISR", async () => {
    for (const route of [letterRoute, systemRoute] as Record<string, unknown>[]) {
      expect(route.dynamic).toBeUndefined();
      expect(route.revalidate).toBeUndefined();
      expect(route.generateStaticParams).toBeUndefined();
    }
    await seed();
    await buildCompanyPages(await dbClient.getDb(), Date.now());
    const r = await letterPage("r");
    expect(r.status).toBe(200);
    expect(r.headers.get("cache-control")).toBe(
      "public, max-age=3600, s-maxage=86400, stale-while-revalidate=86400",
    );
    expect(r.headers.get("x-robots-tag")).toBeNull();
    expect(r.html).toContain("<title>Companies hiring, A to Z: R · Otto Sensei</title>");
    expect(r.html).toContain("<a href=/companies/rocket-labs>Rocket Labs</a><span>6 jobs</span>");
    expect(r.html).not.toContain("/companies/bigco>");
    expect(r.html).toContain("<b aria-current=page>R</b>");
    const de = await letterPage("b", "de");
    expect(de.html).toContain("<a href=/de/companies/bigco>BigCo</a>");
    // A letter with no company is a page kept out of search; one that can't be a letter is a 404.
    const q = await letterPage("q");
    expect(q).toMatchObject({ status: 200 });
    expect(q.headers.get("x-robots-tag")).toBe("noindex");
    for (const letter of ["ab", "A", "0", "rocket-labs"]) {
      const missing = await letterPage(letter);
      expect(missing.status, letter).toBe(404);
      expect(missing.headers.get("cache-control")).toBe("public, max-age=3600, s-maxage=86400");
    }
    expect((await letterPage("r", "xx")).status).toBe(404);
  });

  it("link the companies on each hiring system, the most jobs first, and its guide", async () => {
    await seed();
    await buildCompanyPages(await dbClient.getDb(), Date.now());
    const ashby = await systemPage("ashby");
    expect(ashby.status).toBe(200);
    expect(ashby.html).toContain("<title>Companies that hire with Ashby · Otto Sensei</title>");
    expect(ashby.html).toContain("<a href=/companies/rocket-labs>Rocket Labs</a>");
    expect(ashby.html).not.toContain("/companies/bigco>");
    expect(ashby.html).toContain("<a href=/ats/ashby>How Ashby reads your resume</a>");
    expect(ashby.html).toContain("<a href=/companies/a-z/r>R</a>");
    const fr = await systemPage("greenhouse", "fr");
    expect(fr.html).toContain("<a href=/fr/companies/bigco>BigCo</a>");
    // Before its first company, a listed system is a page kept out of search.
    const lever = await systemPage("lever");
    expect(lever.status).toBe(200);
    expect(lever.headers.get("x-robots-tag")).toBe("noindex");
    // A remote job feed, a system the job read doesn't know companies by, and a made-up one are 404s.
    for (const system of ["himalayas", "taleo", "nope"])
      expect((await systemPage(system)).status, system).toBe(404);
  });

  it("read the name from the page's data on a row built before the name column", async () => {
    await seed();
    const db = await dbClient.getDb();
    await buildCompanyPages(db, Date.now());
    await db.execute(sql`update public.public_company_pages set name = null, jobs = null`);
    expect((await letterPage("r")).html).toContain(
      "<a href=/companies/rocket-labs>Rocket Labs</a><span>6 jobs</span>",
    );
  });

  it("throw when the read fails, so no page is kept from it", async () => {
    const down = vi.spyOn(dbClient, "getDb").mockRejectedValue(new Error("db down"));
    try {
      await expect(letterPage("r")).rejects.toThrow("the read failed");
      await expect(systemPage("ashby")).rejects.toThrow("the read failed");
    } finally {
      down.mockRestore();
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
    for (const path of ["/companies/a-z/b", "/companies/a-z/r", "/de/companies/a-z/r"])
      expect(companies).toContain(`<loc>${absoluteUrl(path)}</loc>`);
    expect(companies).not.toContain("/companies/a-z/q<");
    expect(companies).toContain(`<loc>${absoluteUrl("/companies/ats/ashby")}</loc>`);
    expect(companies).toContain(`<loc>${absoluteUrl("/es/companies/ats/greenhouse")}</loc>`);
    expect(companies).not.toContain("/companies/ats/lever<");
    expect(companies).not.toContain(
      `hreflang="fr" href="${absoluteUrl("/fr/companies/rocket-labs")}"`,
    );
    const index = await sitemapIndex().text();
    expect(index).toContain(`<loc>${absoluteUrl("/sitemaps/companies.xml")}</loc>`);
    expect(index).toContain(`<loc>${absoluteUrl("/sitemap.xml")}</loc>`);
  });
});
