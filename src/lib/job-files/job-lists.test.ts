import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { TEST_ASSETS } from "@/lean/assets";
import { LIVE_SCRIPT } from "@/lean/paths";
import type { BoardJob, BoardResponse } from "@/lib/board/board";
import { resetEnvForTests } from "@/lib/env";
import { exportJobLists, LISTS_MANIFEST, type ListSource } from "./job-lists";
import { localSink, type FileSink } from "./sink";

const NOW = Date.UTC(2026, 11, 21, 6);

const job = (at: number): BoardJob => ({
  id: `job-${at}`,
  title: `Registered nurse ${at}`,
  company: "Acme Health",
  companySlug: "acme-health",
  logo: null,
  place: "Toronto, ON",
  country: "CA",
  workplace: "onsite",
  level: "mid",
  type: "full_time",
  pay: { min: 80_000, max: 95_000, currency: "CAD", period: "year" },
  postedAt: new Date(NOW - at * 3_600_000).toISOString(),
  skills: [],
  isNew: false,
  visa: false,
});

const answer = (total: number, most = 9): BoardResponse => ({
  total,
  page: 1,
  pages: 1,
  updatedAt: new Date(NOW).toISOString(),
  newToday: 3,
  countries: 1,
  companies: 4,
  facets: {
    posted: { any: total, "24h": 3, "7d": 12, "30d": total },
    level: {},
    workplace: { remote: 5, hybrid: 0, onsite: total - 5 },
    region: {},
    pay: 20,
    visa: 2,
    type: {},
    startup: 0,
    country: [{ code: "CA", n: total }],
    role: {},
  },
  topCompanies: [
    { name: "Acme Health", slug: "acme-health", logo: null, count: most },
    { name: "Maple Care", slug: "maple-care", logo: null, count: 2 },
  ],
  postedByDay: [],
  cities: [],
  payByLevel: { mid: { median: 87_500, currency: "CAD", n: 20 } },
  jobs: Array.from({ length: 5 }, (_, at) => job(at + 1)),
});

// Registered nurses in Canada, and chefs in the UK who nearly all work for one company.
const source = (nurses = 120, chefs = true): ListSource => ({
  async countOf(params) {
    if (params.q === "registered nurse" && !params.workplace)
      return { total: nurses, countries: [{ code: "CA", n: nurses }], cities: [] };
    if (chefs && params.q === "chef" && !params.workplace)
      return { total: 200, countries: [{ code: "GB", n: 60 }], cities: [] };
    return { total: Object.keys(params).length === 0 ? 5_000 : 0, countries: [], cities: [] };
  },
  pageOf: async (params) =>
    params.q === "chef"
      ? answer(params.country ? 60 : 200, params.country ? 55 : 9)
      : answer(nurses),
});

describe("finished job list pages", () => {
  let dir = "";
  let publicDir = "";
  let puts: string[] = [];
  let sink: FileSink;

  beforeAll(async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://www.ottosensei.com");
    resetEnvForTests();
    publicDir = await mkdtemp(path.join(tmpdir(), "otto-lists-public-"));
    await mkdir(path.join(publicDir, "_l/a"), { recursive: true });
    await writeFile(path.join(publicDir, "_l/a/site.css"), "a{}");
  });
  beforeEach(async () => {
    puts = [];
    dir = await mkdtemp(path.join(tmpdir(), "otto-lists-"));
    const local = localSink(dir);
    sink = {
      begin: (...args) => local.begin(...args),
      put: (bucket, key, bytes, meta) => {
        puts.push(key);
        return local.put(bucket, key, bytes, meta);
      },
    };
  });
  afterAll(async () => {
    vi.unstubAllEnvs();
    resetEnvForTests();
    await rm(publicDir, { recursive: true, force: true });
  });

  const run = async (from: ListSource, now = NOW) =>
    exportJobLists(sink, {
      source: from,
      companyPages: new Set(["acme-health"]),
      assets: TEST_ASSETS,
      previous: await readFile(path.join(dir, "private", LISTS_MANIFEST)).catch(() => null),
      publicDir,
      now,
    });
  const html = (page: string) =>
    readFile(path.join(dir, "public/pages/jobs", `${page}.html`), "utf8");

  it("writes a page for each list, the hub and the sitemap", async () => {
    const stats = await run(source());
    expect(stats).toMatchObject({ lists: 3, jobs: 5_000, gone: 0 });
    const page = await html("registered-nurse/canada");
    expect(page).toContain("<h1>Registered nurse jobs in Canada</h1>");
    expect(page).toContain("Registered nurse jobs in Canada: 120+ open now");
    expect(page).toContain(
      "On December 21, 2026 there are 120 open registered nurse jobs in Canada on Otto Sensei.",
    );
    expect(page).toContain("https://www.ottosensei.com/jobs/registered-nurse/canada");
    expect(page).toContain("C$80k–95k");
    expect(page).toContain(LIVE_SCRIPT);
    // The job opens on the board, in the same search; its company has a page, the other only the board's view.
    expect(page).toMatch(/\/\?q=registered\+nurse&(?:amp;)?country=CA&(?:amp;)?job=job-1/);
    expect(page).toContain("/companies/acme-health");
    expect(page).toContain("/company/maple-care");
    expect(await html("index")).toContain("/jobs/registered-nurse");
    const sitemap = await readFile(path.join(dir, "public/pages/jobs/sitemap.xml"), "utf8");
    expect(sitemap).toContain("<loc>https://www.ottosensei.com/jobs/registered-nurse/canada</loc>");
    expect(sitemap).toContain("<loc>https://www.ottosensei.com/jobs</loc>");
  });

  it("has no page, and no link, for a list that is one company's jobs", async () => {
    await run(source());
    await expect(html("chef/united-kingdom")).rejects.toThrow();
    expect(await html("chef")).not.toContain("/jobs/chef/united-kingdom");
  });

  it("asks people to pay nothing and claims no job posting of its own", async () => {
    await run(source());
    const page = await html("registered-nurse/canada");
    expect(page).not.toContain("JobPosting");
    expect(page).toContain("BreadcrumbList");
  });

  it("writes only what changed, and sends people on from a page that went", async () => {
    await run(source());
    puts = [];
    await run(source());
    expect(puts.filter((key) => /registered-nurse|chef/.test(key))).toEqual([]);
    puts = [];
    const stats = await run(source(120, false));
    expect(stats.gone).toBe(1);
    expect(await html("chef")).toContain('url=https://www.ottosensei.com/jobs"');
    puts = [];
    await run(source(120, false));
    expect(puts.filter((key) => key.includes("chef"))).toEqual([]);
  });

  it("writes a small list's changed page every fourth day, and says when it was written", async () => {
    await run(source());
    const days: number[] = [];
    for (let day = 1; day <= 8; day++) {
      puts = [];
      await run(source(120 + day), NOW + day * 24 * 60 * 60 * 1_000);
      if (puts.some((key) => key.endsWith("registered-nurse/canada.html"))) days.push(day);
    }
    expect(days).toHaveLength(2);
    expect(days[1]! - days[0]!).toBe(4);
    const written = new Date(NOW + days[1]! * 24 * 60 * 60 * 1_000).toISOString().slice(0, 10);
    const sitemap = await readFile(path.join(dir, "public/pages/jobs/sitemap.xml"), "utf8");
    expect(sitemap.replace(/\s/g, "")).toContain(
      `/jobs/registered-nurse/canada</loc><lastmod>${written}</lastmod>`,
    );
  });

  it("writes nothing when most of the jobs went missing", async () => {
    await run(source());
    puts = [];
    await expect(run(source(0, false))).rejects.toThrow("nothing was written");
    expect(puts).toEqual([]);
  });
});
