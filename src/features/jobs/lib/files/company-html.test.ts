import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { getPathMatch } from "next/dist/shared/lib/router/utils/path-match";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { ENABLED_LOCALES } from "@/i18n/config";
import { TEST_ASSETS } from "@/lean/assets";
import companyRow from "@/lean/fixtures/company.json";
import { renderCompany } from "@/lean/pages/company";
import { LIVE_SCRIPT } from "@/lean/paths";
import { sheetInside } from "@/lean/sheet";
import { resetEnvForTests } from "@/lib/env";
import type { CompanyPageData } from "@/features/jobs/lib/companies/company-pages";
import { exportCompanyHtml, MANIFEST, pageFile } from "./company-html";
import { LIVE_PAGES } from "./layout";
import { localSink, type FileSink } from "./sink";

// Every company and amount has its page here (kept.test.ts checks the real list).
vi.mock("@/content/kept", () => import("@/content/kept-all"));

// The site's own page but for the shared script, which a file loads from the live deployment.
const FILE_ASSETS = { ...TEST_ASSETS, js: LIVE_SCRIPT };
const ROW = companyRow as CompanyPageData;
const DAY = 24 * 60 * 60 * 1_000;
const NOW = Date.UTC(2026, 11, 19, 6);
const company = (slug: string, jobs = 12): CompanyPageData => ({ ...ROW, slug, name: slug, jobs });
const set = (...rows: CompanyPageData[]) => new Map(rows.map((row) => [row.slug, row]));

describe("finished company pages", () => {
  let dir = "";
  let publicDir = "";
  let puts: string[] = [];
  const sink = (): FileSink => {
    const local = localSink(dir);
    return {
      begin: local.begin,
      put: async (bucket, key, bytes, meta) => {
        puts.push(key);
        await local.put(bucket, key, bytes, meta);
      },
    };
  };
  const run = async (
    companies: Map<string, CompanyPageData>,
    options: {
      now?: number;
      limit?: number;
      shown?: string[];
      founders?: Map<string, number>;
    } = {},
  ) => {
    puts = [];
    return exportCompanyHtml(sink(), {
      companies,
      assets: TEST_ASSETS,
      previous: await readFile(path.join(dir, "private", MANIFEST)).catch(() => null),
      publicDir,
      alerts: true,
      now: NOW,
      ...options,
    });
  };
  const page = (key: string) => readFile(path.join(dir, "public", pageFile(key)), "utf8");
  const written = () => puts.filter((key) => key.startsWith("pages/company/"));

  beforeAll(() => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://www.ottosensei.com");
    resetEnvForTests();
  });
  afterAll(() => {
    vi.unstubAllEnvs();
    resetEnvForTests();
  });
  beforeEach(async () => {
    dir = await mkdtemp(path.join(tmpdir(), "otto-html-"));
    publicDir = path.join(dir, "site");
    await mkdir(path.join(publicDir, "_l/a"), { recursive: true });
    await writeFile(path.join(publicDir, "_l/a/s.00000000.css"), "body{}");
    await writeFile(path.join(publicDir, LIVE_SCRIPT), "0");
    return () => rm(dir, { recursive: true, force: true });
  });

  it("writes each page in every language exactly as the site prints it, after the files it links to", async () => {
    const stats = await run(set(company("acme"), company("globex")));
    const inside = await sheetInside(FILE_ASSETS, publicDir);
    expect(stats).toMatchObject({ companies: 2, pages: 10, written: 10, waiting: 0, gone: 0 });
    for (const [locale, segment] of ENABLED_LOCALES.map((l) => [l, l.toLowerCase()] as const))
      expect((await page(`${segment}/acme`)).replace(/<!--\/?email_off-->/g, "")).toBe(
        inside(await renderCompany(locale, company("acme"), FILE_ASSETS, { alerts: true })),
      );
    expect(puts[0]).toBe("pages/assets/s.00000000.css");
    expect(puts.at(-1)).toBe(MANIFEST);
  });

  it("says how many founders we know, with the way to them, and nothing when we know none", async () => {
    await run(set(company("acme"), company("globex")), { founders: new Map([["acme", 2]]) });
    const acme = await page("en/acme");
    expect(acme).toContain("We know of 2 founders of acme. There may be more.");
    expect(acme).toMatch(/<a href="?\/company\/acme"?>See these founders<\/a>/);
    expect(await page("de/acme")).toMatch(/<a href="?\/de\/company\/acme"?>/);
    expect(await page("en/globex")).not.toContain("founders-title");
  });

  it("marks every email link, so Cloudflare leaves it as it is", async () => {
    await run(set(company("acme")));
    const html = await page("en/acme");
    const links = html.match(/<a [^>]*href="?mailto:/g) ?? [];
    expect(links.length).toBeGreaterThan(0);
    expect(html.match(/<!--email_off--><a [^>]*href="?mailto:/g)).toHaveLength(links.length);
  });

  it("writes nothing twice: the next run sends only what changed", async () => {
    await run(set(company("acme"), company("globex")));
    expect((await run(set(company("acme"), company("globex")))).written).toBe(0);
    expect(puts).toEqual([LIVE_PAGES, MANIFEST]);
    await run(set(company("acme", 13), company("globex")), { now: NOW + 7 * DAY });
    expect(written()).toHaveLength(5);
    expect(written().every((key) => key.endsWith("/acme.html"))).toBe(true);
  });

  it("lets a changed page rest: a week, a big employer's 3 days", async () => {
    await run(set(company("small"), company("big", 60)));
    const later = set(company("small", 13), company("big", 61));
    expect(await run(later, { now: NOW + 2 * DAY })).toMatchObject({ written: 0, waiting: 0 });
    await run(later, { now: NOW + 3 * DAY });
    expect(written()).toHaveLength(5);
    expect(written().every((key) => key.endsWith("/big.html"))).toBe(true);
    await run(later, { now: NOW + 7 * DAY });
    expect(written()).toHaveLength(5);
    expect(written().every((key) => key.endsWith("/small.html"))).toBe(true);
  });

  it("leaves a page whose only change is its Updated day as it is", async () => {
    await run(set({ ...company("acme"), built: "2026-12-18" }));
    expect((await run(set({ ...company("acme"), built: "2026-12-19" }))).written).toBe(0);
    await run(set({ ...company("acme", 13), built: "2026-12-19" }), { now: NOW + 7 * DAY });
    expect(written().every((key) => key.endsWith("/acme.html"))).toBe(true);
    expect(written().length).toBeGreaterThan(0);
  });

  it("stays under a day's limit: new pages first, then the ones written longest ago", async () => {
    await run(set(company("old")), { now: NOW - 8 * DAY });
    await run(set(company("old"), company("mid")), { now: NOW - 4 * DAY });
    const all = set(company("old", 1_000), company("mid", 1_000), company("new"));
    const stats = await run(all, { limit: 8 });
    expect(stats).toMatchObject({ written: 8, waiting: 7 });
    const slugs = written().map((key) => path.basename(key, ".html"));
    expect(slugs.filter((slug) => slug === "new")).toHaveLength(5);
    expect(slugs.filter((slug) => slug === "old")).toHaveLength(3);
    // What waited goes out on the next run.
    expect(await run(all)).toMatchObject({ written: 7, waiting: 0 });
  });

  it("turns a gone company's page into one that says it has no jobs, once, and back when it returns", async () => {
    await run(set(company("acme"), company("globex")));
    expect(await run(set(company("acme")))).toMatchObject({ written: 5, gone: 5 });
    const html = await page("en/globex");
    expect(html).toContain("noindex");
    expect(html).not.toContain("globex");
    expect(html).toContain("No open jobs here right now");
    expect(html).toMatch(/href="?\/companies["? >]/);
    expect(await run(set(company("acme")))).toMatchObject({ written: 0, gone: 5 });
    await run(set(company("acme"), company("globex")));
    expect(await page("en/globex")).toContain("globex");
  });

  it("writes a page Google has shown though its company has no jobs, after the real ones, once", async () => {
    const shown = ["en/acme", "en/closed-co", "de/closed-co"];
    expect(await run(set(company("acme")), { shown, limit: 5 })).toMatchObject({ waiting: 2 });
    expect(written().every((key) => key.endsWith("/acme.html"))).toBe(true);
    expect(await run(set(company("acme")), { shown })).toMatchObject({ written: 2, gone: 2 });
    expect(await page("de/closed-co")).toContain("Hier gibt es gerade keine offenen Stellen");
    expect(await page("en/closed-co")).toContain("noindex");
    expect(await run(set(company("acme")), { shown })).toMatchObject({ written: 0 });
    await run(set(company("acme"), company("closed-co")), { shown });
    expect(await page("en/closed-co")).toContain("closed-co");
  });

  it("refuses to run on an empty or half-read store", async () => {
    await expect(run(set())).rejects.toThrow(/nothing was written/);
    await run(set(company("a"), company("b"), company("c")));
    await expect(run(set(company("a")))).rejects.toThrow(/nothing was written/);
    expect(puts).toEqual([]);
  });
});

describe("the site's address rules", () => {
  type Rule = { source: string; destination: string };
  const rules = async (url?: string) => {
    vi.resetModules();
    if (url) vi.stubEnv("COMPANY_PAGES_URL", url);
    const { default: config } = await import("../../../../../next.config");
    const found = {
      ...((await config.rewrites?.()) as { beforeFiles: Rule[]; afterFiles: Rule[] }),
      redirects: (await config.redirects?.()) as Rule[],
    };
    vi.unstubAllEnvs();
    return found;
  };
  const to = (found: Rule[], address: string) => {
    for (const rule of found) {
      const params = getPathMatch(rule.source, { strict: true })(address);
      if (params)
        return rule.destination.replace(/:(\w+)[*+]?/g, (_, key: string) =>
          [params[key] ?? ""].flat().join("/"),
        );
    }
    return null;
  };

  it("serve a company page from its file once COMPANY_PAGES_URL is set, and only then", async () => {
    const off = await rules();
    expect(to(off.beforeFiles, "/companies/acme")).toBe("/en/companies/acme");
    expect(to(off.afterFiles, "/_l/a/s.1.css")).toBeNull();

    const on = await rules("https://data.ottosensei.com/pages/");
    const files = "https://data.ottosensei.com/pages";
    expect(to(on.beforeFiles, "/companies/acme-2")).toBe(`${files}/company/en/acme-2.html`);
    expect(to(on.beforeFiles, "/pt-br/companies/acme")).toBe(`${files}/company/pt-br/acme.html`);
    expect(to(on.afterFiles, "/_l/a/s.1.css")).toBe(`${files}/assets/s.1.css`);
    // The list and its A to Z and hiring-system pages stay with the app.
    expect(to(on.beforeFiles, "/companies")).toBe("/en/companies");
    expect(to(on.beforeFiles, "/companies/a-z/b")).toBe("/en/companies/a-z/b");
    expect(to(on.beforeFiles, "/es/companies/ats/workday")).toBeNull();
  });

  it("serve the job lists from their files, and send other old jobs addresses to the startup jobs", async () => {
    const on = await rules("https://data.ottosensei.com/pages/");
    const files = "https://data.ottosensei.com/pages/jobs";
    expect(to(on.beforeFiles, "/jobs")).toBe(`${files}/index.html`);
    expect(to(on.beforeFiles, "/jobs/registered-nurse")).toBe(`${files}/registered-nurse.html`);
    expect(to(on.beforeFiles, "/jobs/remote-registered-nurse/canada")).toBe(
      `${files}/remote-registered-nurse/canada.html`,
    );
    expect(to(on.beforeFiles, "/jobs/in/new-york")).toBe(`${files}/in/new-york.html`);
    expect(to(on.beforeFiles, "/sitemaps/jobs.xml")).toBe(`${files}/sitemap.xml`);
    expect(to(on.beforeFiles, "/jobs/abc")).toBeNull();
    for (const address of ["/jobs", "/jobs/remote", "/jobs/remote/germany", "/jobs/chef/ireland"])
      expect(to(on.redirects, address), address).toBeNull();
    for (const address of ["/jobs/abc", "/jobs/chefs", "/jobs/abc/germany"])
      expect(to(on.redirects, address), address).toBe("/startup-jobs");
    expect(to(on.redirects, "/de/jobs/abc")).toBe("/de/startup-jobs");
    expect(to((await rules()).redirects, "/jobs/remote")).toBe("/startup-jobs");
  });
});
