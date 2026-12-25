import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { TEST_ASSETS } from "@/lean/assets";
import { LIVE_SCRIPT } from "@/lean/paths";
import type { BoardJob, BoardResponse } from "@/features/board/lib/board";
import { resetEnvForTests } from "@/lib/env";
import type { ListFacts } from "@/features/jobs/lib/lists/lists";
import { exportJobLists, LISTS_MANIFEST, type ListSource } from "./job-lists";
import { localSink, type FileSink } from "./sink";

const NOW = Date.UTC(2026, 11, 21, 6);
const DAY = 24 * 60 * 60 * 1_000;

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
  payByLevel: { mid: { median: 87_500, currency: "CAD", n: 20 } },
  jobs: Array.from({ length: 5 }, (_, at) => job(at + 1)),
});

const jobs = (from: number, n: number) => Int32Array.from({ length: n }, (_, at) => from + at);
const none = { jobs: jobs(0, 0), countries: [], cities: [] };
const FACTS: ListFacts = {
  pay: { low: 80_000, middle: 87_500, high: 95_000, currency: "CAD", n: 20 },
  skills: [
    { name: "Triage", share: 0.62 },
    { name: "Epic", share: 0.31 },
  ],
  offers: 12,
  offering: new Set(["job-2"]),
};

const source = (nurses = 120, chefs = true, elsewhere = 180): ListSource => ({
  async countOf({ q, workplace, startup, visa }) {
    if (workplace || startup) return none;
    if (q === "registered nurse" && (!visa || nurses > 0)) {
      const canada = visa ? jobs(0, 40) : jobs(0, nurses);
      const all = visa ? canada : jobs(0, nurses + elsewhere);
      return { jobs: all, countries: [{ code: "CA", jobs: canada }], cities: [] };
    }
    if (chefs && q === "chef" && !visa)
      return {
        jobs: jobs(9_000, 200),
        countries: [{ code: "GB", jobs: jobs(9_000, 60) }],
        cities: [],
      };
    return none;
  },
  pageOf: async ({ q, country, visa }) =>
    !q
      ? answer(5_000)
      : q === "chef"
        ? answer(country ? 60 : 200, country ? 55 : 9)
        : answer(visa ? 40 : country ? nurses : nurses + elsewhere),
  factsOf: () => FACTS,
});

describe("finished job list pages", () => {
  let dir = "";
  let publicDir = "";
  let puts: string[] = [];
  let booked = 0;
  let sink: FileSink;

  beforeAll(async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://www.ottosensei.com");
    resetEnvForTests();
    publicDir = await mkdtemp(path.join(tmpdir(), "otto-lists-public-"));
    await mkdir(path.join(publicDir, "_l/a"), { recursive: true });
    await writeFile(path.join(publicDir, "_l/a/s.00000000.css"), "a{}");
    await writeFile(path.join(publicDir, "_l/a/t.00000000.woff2"), "f");
    await writeFile(path.join(publicDir, "_l/a/c.00000000.js"), "1");
  });
  beforeEach(async () => {
    puts = [];
    dir = await mkdtemp(path.join(tmpdir(), "otto-lists-"));
    const local = localSink(dir);
    sink = {
      begin: async (_bytes, files) => void (booked = files),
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
    expect(stats).toMatchObject({ lists: 4, jobs: 5_000, repeats: 1 });
    const page = await html("registered-nurse/canada");
    expect(page).toContain("<h1>Registered nurse jobs in Canada</h1>");
    expect(page).toContain("Registered nurse jobs in Canada: 120+ open now");
    expect(page).toContain(
      "On December 21, 2026 there are 120 open registered nurse jobs in Canada on Otto Sensei.",
    );
    expect(page).toContain("https://www.ottosensei.com/jobs/registered-nurse/canada");
    expect(page).toContain(
      "120 open registered nurse jobs in Canada, 12 new this week. Usual pay C$80k to C$95k a year. Acme Health and Maple Care hire the most. Checked every day.",
    );
    expect(page).toContain("How much do registered nurse jobs in Canada pay?");
    expect(page).toContain("62% ask for Triage and 31% for Epic");
    expect(page).toContain("Apply to registered nurse jobs in Canada");
    expect(page).toMatch(/\/login\?next=%2F%3Fq%3Dregistered/);
    expect(page).toContain("C$80k–95k");
    expect(page).toContain(LIVE_SCRIPT);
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

  it("says why a job is on a visa list, and which posts offer one", async () => {
    await run(source());
    const page = await html("visa-sponsorship/registered-nurse");
    expect(page).toContain("<h1>Registered nurse visa sponsorship jobs</h1>");
    expect(page).toContain("The posts marked Offers a visa say so themselves.");
    expect(page).toContain("is on the UK register of licensed sponsors or has approved H-1B");
    expect(page).toContain("is not a promise for one job");
    expect(page.match(/<em>Offers a visa<\/em>/g)).toHaveLength(1);
    expect(await html("registered-nurse/canada")).not.toContain("Offers a visa");
  });

  it("keeps one of two lists with the same jobs, and the other's address leads there", async () => {
    await run(source());
    const stats = await run(source(120, true, 10));
    expect(stats).toMatchObject({ lists: 3, repeats: 2 });
    expect(await html("registered-nurse/canada")).toContain(
      'url=https://www.ottosensei.com/jobs/registered-nurse"',
    );
    expect(await html("registered-nurse")).not.toContain('href="/jobs/registered-nurse/canada"');
  });

  it("claims no job posting of its own, and leads to Pro inside the same search", async () => {
    await run(source());
    const page = await html("registered-nurse/canada");
    expect(page).toMatch(/\/\?q=registered\+nurse&(?:amp;)?country=CA&(?:amp;)?pro=/);
    const ids = [...page.matchAll(/ id="?([\w-]+)/g)].map(([, id]) => id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(page).not.toContain("JobPosting");
    expect(page).toContain("BreadcrumbList");
  });

  it("writes only what changed, and sends people on from a page that went", async () => {
    await run(source());
    puts = [];
    await run(source());
    expect(puts.filter((key) => /registered-nurse|chef/.test(key))).toEqual([]);
    puts = [];
    await run(source(120, false));
    expect(await html("chef")).toContain('url=https://www.ottosensei.com/jobs"');
    puts = [];
    await run(source(120, false));
    expect(puts.filter((key) => key.includes("chef"))).toEqual([]);
  });

  it("sends up fonts and drawings only: no page names another script or a style file", async () => {
    expect((await run(source())).files).toBe(2);
    expect(puts.filter((key) => !key.startsWith("pages/jobs/")).slice(0, 2)).toEqual([
      "pages/assets/t.00000000.woff2",
      "_next/lean/t.00000000.woff2",
    ]);
    expect(puts.filter((key) => /\.(js|css)$/.test(key))).toEqual([]);
    for (const page of ["registered-nurse/canada", "index"]) {
      const named = [...(await html(page)).matchAll(/\/_l\/a\/[\w.-]+\.(?:js|css)/g)];
      expect(named.map(([file]) => file)).toEqual([LIVE_SCRIPT]);
    }
    expect((await run(source())).files).toBe(0);
  });

  it("writes a small list's changed page when it is a week old, a missed day the day after", async () => {
    await run(source());
    const days: number[] = [];
    for (const day of [1, 2, 3, 4, 5, 6, 8, 8, 9, 10, 11, 12, 13, 14, 15]) {
      puts = [];
      await run(source(120 + day + days.length), NOW + day * DAY);
      if (puts.some((key) => key.endsWith("registered-nurse/canada.html"))) days.push(day);
    }
    expect(days).toEqual([8, 15]);
    const written = new Date(NOW + 15 * DAY).toISOString().slice(0, 10);
    const sitemap = await readFile(path.join(dir, "public/pages/jobs/sitemap.xml"), "utf8");
    expect(sitemap.replace(/\s/g, "")).toContain(
      `/jobs/registered-nurse/canada</loc><lastmod>${written}</lastmod>`,
    );
  });

  it("writes a list of 1,000 jobs or more every day, once", async () => {
    const list = (key: string) => key.endsWith("registered-nurse/canada.html");
    await run(source(1_200, true, 1_800));
    puts = [];
    await run(source(1_500, true, 1_800));
    expect(puts.filter(list)).toEqual([]);
    await run(source(1_800, true, 1_800), NOW + DAY);
    await run(source(2_100, true, 1_800), NOW + DAY);
    expect(puts.filter(list)).toHaveLength(1);
  });

  it("books the writes it makes: three for a second run the same day", async () => {
    await run(source());
    expect(booked).toBe(puts.length);
    puts = [];
    await run(source(150));
    expect([booked, puts.length]).toEqual([3, 3]);
  });

  it("writes nothing when most of the jobs went missing", async () => {
    await run(source());
    puts = [];
    await expect(run(source(0, false))).rejects.toThrow("nothing was written");
    expect(puts).toEqual([]);
  });
});
