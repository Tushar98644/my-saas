import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { companyPageShards } from "@/db/schema";
import { resetDb } from "@/features/auth/lib/test-helpers";
import {
  deployedCompanyPage,
  deployedDirectory,
  shardOf,
  setCompanyPageFiles,
} from "./company-page-files";
import { exportCompanyPages, loadShards, writeShards } from "./company-page-shards";
import {
  buildCompanyPages,
  readCompanyPage,
  relatedCompanies,
  type CompanyPageData,
} from "./company-pages";
import { readBytes } from "../store/egress";
import * as publicPages from "./public-pages";
import type { CompanyEntry } from "./public-pages";
import { saveJobs, syncBoards } from "../store/store";
import type { RawJob } from "../read/parsers";

// Every company and amount has its page here (kept.test.ts checks the real list).
vi.mock("@/content/kept", () => import("@/content/kept-all"));

const DAY = 24 * 60 * 60 * 1_000;
const NOW = Date.now();

const job = (id: string, title: string, location: string, remote = false): RawJob => ({
  externalId: id,
  company: "",
  title,
  location,
  remote,
  employmentType: "full_time",
  postedAt: NOW - DAY,
  validThrough: null,
  url: `https://jobs.example.com/${id}`,
  text: "Build things with TypeScript and Postgres.",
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
      job("r1", "Senior Software Engineer", "San Francisco, CA"),
      job("r2", "Backend Engineer", "Remote - US", true),
      job("r3", "Product Designer", "Berlin, Germany"),
      job("r4", "Platform Engineer", "San Francisco, CA"),
    ],
    NOW,
    { snapshot: true },
  );
  await saveJobs(
    db,
    { source: "greenhouse", board: "bigco" },
    [job("b1", "Data Analyst", "London, UK")],
    NOW,
    { snapshot: true },
  );
  return db;
}

const tempDir = () => mkdtempSync(path.join(tmpdir(), "company-pages-"));
const shardXmins = async (db: Awaited<ReturnType<typeof getDb>>) =>
  db.execute(sql`select string_agg(xmin::text, ',' order by shard) as v from company_page_shards`);

describe("the company page shards", () => {
  beforeEach(resetDb);

  it("stores each company's page with its places already named and only what the page shows", async () => {
    const db = await seed();
    expect(await readCompanyPage(db, "rocket-labs")).toBeNull();
    const built = await buildCompanyPages(db, NOW);
    expect(built).toEqual({
      companies: 2,
      written: 2,
      kept: 0,
      waiting: 0,
      failed: [],
      error: null,
      deleted: 0,
      shards: 256,
    });

    const rocket = await readCompanyPage(db, "rocket-labs");
    expect(rocket).toMatchObject({
      slug: "rocket-labs",
      name: "Rocket Labs",
      jobs: 4,
      remote: 1,
      startup: true,
      yc: "W24",
      source: "ashby",
      careers: "https://jobs.ashbyhq.com/rocket",
      city: { name: "San Francisco", country: "US" },
    });
    expect(rocket?.detail.jobs.map((listed) => listed.title).sort()).toEqual([
      "Backend Engineer",
      "Platform Engineer",
      "Product Designer",
      "Senior Software Engineer",
    ]);
    expect(rocket?.detail.cities).toEqual([
      expect.objectContaining({ name: "San Francisco", n: 2 }),
      expect.objectContaining({ name: "Berlin", n: 1 }),
    ]);
    expect(rocket?.month).toBe(new Date(NOW).toISOString().slice(0, 7));
    // The day for the "Updated" line comes from built_at, and every system its jobs come from is kept.
    expect(rocket?.built).toBe(new Date(NOW).toISOString().slice(0, 10));
    expect(rocket?.sources?.[0]).toBe(rocket?.source);
    expect(rocket?.related).toEqual([{ slug: "bigco", name: "BigCo", jobs: 1 }]);
    // The deploy's copy: the same pages, and the directory's light lines for every company with an open job.
    const dir = tempDir();
    expect(await exportCompanyPages(db, dir)).toMatchObject({ companies: 2 });
    setCompanyPageFiles(dir);
    expect(await deployedCompanyPage("rocket-labs")).toEqual(rocket);
    expect(await deployedCompanyPage("no-such-company")).toBeNull();
    expect(await deployedDirectory()).toEqual([
      { slug: "bigco", name: "BigCo", jobs: 1, source: "greenhouse" },
      { slug: "rocket-labs", name: "Rocket Labs", jobs: 4, source: "ashby" },
    ]);
    expect(Object.keys(rocket ?? {})).not.toContain("names");
    expect(Object.keys(rocket ?? {})).not.toContain("boards");
    expect(await readCompanyPage(db, "no-such-company")).toBeNull();
  });

  it("removes a company with no open job left and counts what it wrote", async () => {
    const db = await seed();
    const gone = { slug: "gone-co", name: "Gone", jobs: 1, built: "2026-01-01" } as CompanyPageData;
    await writeShards(
      db,
      [{ shard: shardOf("gone-co"), pages: { "gone-co": gone }, sigs: { "gone-co": ["x", "y"] } }],
      new Map(),
      new Date(NOW - DAY),
    );
    const built = await buildCompanyPages(db, NOW);
    expect(built).toMatchObject({ companies: 2, written: 2, deleted: 1 });
    expect(await readCompanyPage(db, "gone-co")).toBeNull();

    // A second run finds nothing changed: it reads and writes no company, and has nothing left to remove.
    const before = await shardXmins(db);
    expect(await buildCompanyPages(db, NOW + 1_000)).toMatchObject({
      written: 0,
      kept: 2,
      deleted: 0,
      shards: 0,
    });
    expect(await shardXmins(db)).toEqual(before);
    // The build's own keys never reach the page.
    expect(await readCompanyPage(db, "bigco")).not.toHaveProperty("sig");
    // Asked, it reads and writes every company again.
    expect(await buildCompanyPages(db, NOW + 2_000, { full: true })).toMatchObject({
      written: 2,
      deleted: 0,
    });
  });

  it("never lets a run that started earlier replace a newer shard", async () => {
    const db = await seed();
    await buildCompanyPages(db, NOW);
    const shard = shardOf("bigco");
    const stored = await loadShards(db);
    const older = { slug: "bigco", name: "Older", jobs: 1 } as CompanyPageData;
    await writeShards(
      db,
      [{ shard, pages: { bigco: older }, sigs: { bigco: ["x", "y"] } }],
      stored,
      new Date(NOW - 60_000),
    );
    expect(await readCompanyPage(db, "bigco")).toMatchObject({ name: "BigCo" });
    const rows = await db.select({ builtAt: companyPageShards.builtAt }).from(companyPageShards);
    expect(new Set(rows.map((row) => row.builtAt.getTime()))).toEqual(new Set([NOW]));
  });

  it("reads the stored shards from a current cached copy, not the database", async () => {
    const db = await seed();
    const cacheDir = tempDir();
    await buildCompanyPages(db, NOW, { cacheDir });
    const before = readBytes();
    const stored = await loadShards(db, { cacheDir });
    expect(stored.size).toBe(256);
    expect(stored.get(shardOf("bigco"))?.pages.bigco).toMatchObject({ name: "BigCo" });
    // Only the 256 sums: no shard's bytes.
    expect(readBytes() - before).toBeLessThan(256 * 60);
    // A copy that differs from the database is read again.
    await buildCompanyPages(db, NOW + 1_000, { full: true });
    await db.execute(
      sql`update company_page_shards set sum = 'changed' where shard = ${shardOf("bigco")}`,
    );
    const again = await loadShards(db, { cacheDir });
    expect(again.get(shardOf("bigco"))?.pages.bigco).toMatchObject({ name: "BigCo" });
  });

  it("exports empty files with no database, and the old rows when the shards are not there yet", async () => {
    const empty = tempDir();
    expect(await exportCompanyPages(null, empty)).toEqual({ companies: 0, builtAt: null });
    setCompanyPageFiles(empty);
    await expect(deployedCompanyPage("bigco")).rejects.toThrow("built without them");
    const missing = {
      execute: () => Promise.reject(Object.assign(new Error("gone"), { code: "42P01" })),
    };
    expect(await exportCompanyPages(missing as never, tempDir())).toMatchObject({ companies: 0 });

    const db = await getDb();
    await db.execute(sql`create table public.public_company_pages (slug text primary key, data jsonb not null,
      built_at timestamptz not null)`);
    try {
      await db.execute(sql`insert into public.public_company_pages values ('old-co',
        '{"slug":"old-co","name":"Old Co","jobs":3,"source":"lever","sig":"s","rsig":"r"}', '2026-12-16T05:00:00Z')`);
      const dir = tempDir();
      expect(await exportCompanyPages(db, dir)).toMatchObject({ companies: 1 });
      setCompanyPageFiles(dir);
      expect(await deployedCompanyPage("old-co")).toEqual({
        slug: "old-co",
        name: "Old Co",
        jobs: 3,
        source: "lever",
        built: "2026-12-16",
      });
      expect(await deployedDirectory()).toEqual([
        { slug: "old-co", name: "Old Co", jobs: 3, source: "lever" },
      ]);
    } finally {
      await db.execute(sql`drop table public.public_company_pages`);
    }
  });

  it("stops reading at its deadline, keeps yesterday's pages and leaves the rest for the next run", async () => {
    const db = await seed();
    expect(await buildCompanyPages(db, NOW, { deadline: 0 })).toMatchObject({
      written: 0,
      waiting: 2,
      failed: [],
    });
    expect(await readCompanyPage(db, "bigco")).toBeNull();
    await buildCompanyPages(db, NOW + 1_000);
    const late = await buildCompanyPages(db, NOW + 2_000, { full: true, deadline: 0 });
    expect(late).toMatchObject({ written: 0, waiting: 2, deleted: 0 });
    expect(await readCompanyPage(db, "bigco")).toMatchObject({ name: "BigCo", jobs: 1 });
  });

  it("keeps yesterday's page for a company whose read failed, so it never turns into a 404", async () => {
    const db = await seed();
    await buildCompanyPages(db, NOW);
    const read = publicPages.companyDetail;
    // Read in groups; a group that fails is read one by one.
    const groups = vi.spyOn(publicPages, "companyDetails").mockRejectedValue(new Error("group"));
    const flaky = vi
      .spyOn(publicPages, "companyDetail")
      .mockImplementation((database, entry, now) =>
        entry.boards.length > 0 && entry.names.includes("BigCo")
          ? Promise.reject(new Error("statement timeout"))
          : read(database, entry, now),
      );
    try {
      const built = await buildCompanyPages(db, NOW + 1_000, { full: true });
      expect(built).toMatchObject({
        written: 1,
        failed: ["bigco"],
        error: "statement timeout",
        deleted: 0,
      });
      expect(await readCompanyPage(db, "bigco")).toMatchObject({ name: "BigCo", jobs: 1 });
    } finally {
      flaky.mockRestore();
      groups.mockRestore();
    }
  });

  it("reports the database's own reason for a failed read, on one line, without the query's params", async () => {
    const db = await seed();
    const read = publicPages.companyDetail;
    // Read in groups; a group that fails is read one by one.
    const groups = vi.spyOn(publicPages, "companyDetails").mockRejectedValue(new Error("group"));
    const flaky = vi
      .spyOn(publicPages, "companyDetail")
      .mockImplementation((database, entry, now) =>
        entry.boards.length > 0 && entry.names.includes("BigCo")
          ? Promise.reject(
              new Error("Failed query: select *\nfrom jobs\nparams: bigco,secret-param", {
                cause: new Error("canceling statement due to statement timeout"),
              }),
            )
          : read(database, entry, now),
      );
    try {
      expect(await buildCompanyPages(db, NOW)).toMatchObject({
        failed: ["bigco"],
        error: "canceling statement due to statement timeout",
      });
      flaky.mockImplementation(() =>
        Promise.reject(new Error("Failed query: select *\nfrom jobs\nparams: bigco,secret-param")),
      );
      const built = await buildCompanyPages(db, NOW + 1_000);
      expect(built.error).toBe("Failed query: select * from jobs");
    } finally {
      flaky.mockRestore();
      groups.mockRestore();
    }
  });
});

const entry = (slug: string, jobs: number, city: number, source: string): CompanyEntry => ({
  slug,
  name: slug.toUpperCase(),
  jobs,
  remote: 0,
  hybrid: 0,
  city,
  startup: false,
  yc: null,
  sources: [source as CompanyEntry["sources"][number]],
  boards: [],
  names: [slug],
  careers: null,
  newest: 0,
});

describe("each company's related companies", () => {
  // The most jobs first, as companyEntries lists them: three cities, two hiring systems.
  const entries = Array.from({ length: 30 }, (_, index) =>
    entry(
      `co-${String(index).padStart(2, "0")}`,
      100 - index,
      [1, 2, 3][index % 3]!,
      index % 2 === 0 ? "greenhouse" : "lever",
    ),
  );
  const related = relatedCompanies(entries);
  const slugs = (slug: string) => related.get(slug)!.map((other) => other.slug);

  it("links 8 others: the next in its city and on its system, then its alphabetical neighbours", () => {
    // co-00: city 1 (co-03, co-06, co-09...), greenhouse (co-02, co-04, co-06...), neighbours co-29 (none) and co-01.
    expect(slugs("co-00")).toEqual([
      "co-03",
      "co-06",
      "co-09",
      "co-02",
      "co-04",
      "co-08",
      "co-01",
      "co-10",
    ]);
    for (const [slug, others] of related) {
      expect(others.length, slug).toBe(8);
      expect(new Set(others.map((other) => other.slug)).size, slug).toBe(8);
      expect(
        others.map((other) => other.slug),
        slug,
      ).not.toContain(slug);
    }
    expect(related.get("co-00")![0]).toEqual({ slug: "co-03", name: "CO-03", jobs: 97 });
  });

  it("wraps round each list, so every company is linked from others, not only the biggest", () => {
    const inbound = new Map<string, number>();
    for (const others of related.values())
      for (const other of others) inbound.set(other.slug, (inbound.get(other.slug) ?? 0) + 1);
    for (const company of entries)
      expect(inbound.get(company.slug) ?? 0, company.slug).toBeGreaterThanOrEqual(3);
    expect(slugs("co-27")).toContain("co-00");
  });

  it("links what there is for a company alone in its city and on its system", () => {
    const alone = relatedCompanies([entry("solo", 3, 0, "himalayas")]);
    expect(alone.get("solo")).toEqual([]);
    const two = relatedCompanies([entry("a-co", 3, 0, "lever"), entry("b-co", 2, 9, "ashby")]);
    expect(two.get("a-co")).toEqual([{ slug: "b-co", name: "B-CO", jobs: 2 }]);
  });
});
