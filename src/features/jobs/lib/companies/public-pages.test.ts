import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { jobBoards } from "@/db/schema";
import { resetDb } from "@/features/auth/lib/test-helpers";
import { listingId, publicJobId } from "../store/codes";
import {
  companyDetail,
  companyDetails,
  companyEntries,
  companySlug,
  listedRows,
  mergeCompanies,
  plainName,
  startupSlice,
} from "./public-pages";
import { facetBySlug, startupFacets } from "./public-pages-load";
import { hiringReport } from "./hiring-report";
import { buildPages } from "../files/pages";
import { listingRows } from "../read/records";
import { saveJobs, syncBoards } from "../store/store";
import { storedJobs } from "../test-fixtures";
import type { RawJob } from "../read/parsers";

const DAY = 24 * 60 * 60 * 1_000;
const NOW = Date.now();

function job(id: string, title: string, location: string, remote = false, age = 1): RawJob {
  return {
    externalId: id,
    company: "",
    title,
    location,
    remote,
    employmentType: "full_time",
    postedAt: NOW - age * DAY,
    validThrough: null,
    url: `https://jobs.example.com/${id}`,
    text: "Build things with TypeScript and Postgres.",
  };
}

async function seed() {
  const db = await getDb();
  await syncBoards(db, [
    { ats: "ashby", token: "rocket", company: "Rocket Labs, Inc.", startup: true, yc: "W24" },
    { ats: "greenhouse", token: "tiny", company: "Tiny", startup: true },
    { ats: "greenhouse", token: "bigco", company: "BigCo" },
  ]);
  const save = (source: "ashby" | "greenhouse", board: string, raws: RawJob[]) =>
    saveJobs(db, { source, board }, raws, NOW, { snapshot: true });
  await save("ashby", "rocket", [
    job("r1", "Senior Software Engineer", "San Francisco, CA"),
    job("r2", "Backend Engineer", "Remote - US", true),
    job("r3", "Product Designer", "San Francisco, CA, Hybrid"),
    job("r4", "Old Engineer", "San Francisco, CA", false, 4_000),
  ]);
  await save("greenhouse", "tiny", [job("t1", "Account Executive", "Berlin, Germany")]);
  await save("greenhouse", "bigco", [
    job("b1", "Software Engineer", "London, UK"),
    job("b2", "Data Analyst", "London, UK"),
  ]);
  await saveJobs(
    db,
    { source: "himalayas", board: "" },
    [{ ...job("h1", "Frontend Engineer", "Remote", true), company: "Rocket Labs" }],
    NOW,
    { snapshot: true },
  );
  return db;
}

describe("company slugs", () => {
  it("drops legal suffixes and punctuation, and gives no slug to a name without Latin letters", () => {
    expect(companySlug("Rocket Labs, Inc.")).toBe("rocket-labs");
    expect(companySlug("ACME GmbH")).toBe("acme");
    expect(companySlug("Café & Société")).toBe("cafe-and-societe");
    expect(companySlug("株式会社")).toBe("");
  });

  it("merges a company's boards into one entry named by its biggest one", () => {
    const group = {
      source: "greenhouse",
      token: "acme",
      startup: false,
      yc: null,
      remote: 1,
      hybrid: 0,
      newest: 1_000,
      city: 5_128_581,
    };
    const merged = mergeCompanies([
      { ...group, board: 1, name: "Acme Inc", n: 2 },
      { ...group, board: 2, name: "ACME", n: 5, startup: true, yc: "S21", source: "lever" },
    ]);
    expect(merged).toHaveLength(1);
    expect(merged[0]).toMatchObject({
      slug: "acme",
      name: "ACME",
      jobs: 7,
      remote: 2,
      startup: true,
      yc: "S21",
      sources: ["lever", "greenhouse"],
      boards: [1, 2],
      careers: "https://jobs.lever.co/acme",
    });
  });
});

describe("public job pages", () => {
  beforeEach(resetDb);

  it("counts only startup boards' recent openings, never Himalayas' jobs", async () => {
    const db = await seed();
    const hub = await startupSlice(db, { kind: "all" }, NOW);
    expect(hub.total).toBe(4);
    expect(hub.companyCount).toBe(2);
    expect(hub.remote).toBe(1);
    expect(hub.yc).toBe(3);
    expect(hub.ycCompanies).toBe(1);
    expect(hub.newWeek).toBe(4);
    expect(hub.jobs.map((item) => item.title)).not.toContain("Old Engineer");
    expect(hub.jobs.map((item) => item.title)).not.toContain("Frontend Engineer");
    expect(hub.jobs.every((item) => item.url.startsWith("https://jobs.example.com/"))).toBe(true);
    expect(hub.companies[0]).toMatchObject({ slug: "rocket-labs", yc: "W24", n: 3 });
    expect(hub.families.find((tally) => tally.key === "engineering")?.n).toBe(2);
  });

  it("counts a job posted in more places once, and still in each of its cities", async () => {
    const db = await seed();
    const all = await startupSlice(db, { kind: "all" }, NOW);
    const at = (id: number) => all.jobs.find((item) => item.id === publicJobId(id))?.title;
    const boards = await db.select({ id: jobBoards.id }).from(jobBoards);
    const repeat = boards.map(({ id }) => listingId(id, "r2")).find(at)!;
    expect(at(repeat)).toBe("Backend Engineer");
    const once = await startupSlice(db, { kind: "all" }, NOW, { repeats: [repeat] });
    expect([once.total, once.remote]).toEqual([all.total - 1, all.remote - 1]);
    expect(once.families.find((tally) => tally.key === "engineering")?.n).toBe(1);
    expect(once.cities).toEqual(all.cities);
    expect(once.jobs).toHaveLength(all.jobs.length);
  });

  it("gives every role family, remote, YC and each top city a facet", async () => {
    const db = await seed();
    const hub = await startupSlice(db, { kind: "all" }, NOW);
    const facets = startupFacets(hub);
    expect(facets.map((facet) => facet.slug)).toEqual(
      expect.arrayContaining(["engineering", "remote", "yc", "san-francisco"]),
    );
    expect(facetBySlug(hub, "san-francisco")).toMatchObject({ kind: "city", n: 2 });
    expect(facetBySlug(hub, "legal")).toMatchObject({ kind: "family", n: 0 });
    expect(facetBySlug(hub, "atlantis")).toBeNull();
    expect(facetBySlug(hub, "../etc")).toBeNull();
    const remote = await startupSlice(db, { kind: "remote" }, NOW);
    expect(remote.jobs.map((item) => item.title)).toEqual(["Backend Engineer"]);
    const yc = await startupSlice(db, { kind: "yc" }, NOW);
    expect(yc.total).toBe(3);
    expect(yc.jobs.every((item) => item.yc === "W24")).toBe(true);
  });

  it("gives every startup page the same data from the jobs collected once, and the rest every job", async () => {
    const db = await seed();
    const hub = await startupSlice(db, { kind: "all" }, NOW);
    const [repeat] = (await storedJobs(db)).filter((item) => item.ext === "r2");
    const repeats = [repeat!.id];
    // Twice: nothing of the first is left behind.
    for (let run = 0; run < 2; run++) {
      const pages = await buildPages(db, NOW, repeats);
      expect(Object.keys(pages.slices).length).toBeGreaterThan(startupFacets(hub).length);
      for (const [key, slice] of Object.entries(pages.slices))
        expect(slice, key).toEqual({
          ...(await startupSlice(db, JSON.parse(key), NOW, { repeats })),
          builtAt: NOW,
        });
      expect(pages.report).toEqual({ ...(await hiringReport(db, NOW)), builtAt: NOW });
      expect(pages.companies).toEqual({
        companies: await companyEntries(db, NOW),
        builtAt: NOW,
      });
    }
  });

  it("lists every company with open jobs, startups and others, with its facts", async () => {
    const db = await seed();
    const companies = await companyEntries(db, NOW);
    expect(companies.map((company) => company.slug)).toEqual(["rocket-labs", "bigco", "tiny"]);
    const rocket = companies[0]!;
    expect(rocket).toMatchObject({
      name: "Rocket Labs, Inc.",
      jobs: 3,
      remote: 1,
      hybrid: 1,
      startup: true,
      yc: "W24",
      sources: ["ashby"],
      careers: "https://jobs.ashbyhq.com/rocket",
    });
    expect(companies[1]).toMatchObject({ startup: false, jobs: 2 });
    const detail = await companyDetail(db, rocket, NOW);
    expect(detail.jobs.map((item) => item.title).sort()).toEqual([
      "Backend Engineer",
      "Product Designer",
      "Senior Software Engineer",
    ]);
    expect(detail.cities[0]?.n).toBe(2);
    // Read together, each company gets what a read of its own gives.
    const alone: Awaited<ReturnType<typeof companyDetail>>[] = [];
    for (const company of companies) alone.push(await companyDetail(db, company, NOW));
    const tidy = (read: (typeof alone)[number]) => ({
      ...read,
      families: [...read.families].sort((a, b) => b.n - a.n || a.key.localeCompare(b.key)),
    });
    expect((await companyDetails(db, companies, NOW)).map(tidy)).toEqual(alone.map(tidy));
  });

  it("reads each job's public row exactly as it reads from the full row", async () => {
    const db = await seed();
    const ids = (await storedJobs(db)).map((row) => row.id);
    const full = await listingRows(db, ids);
    const listed = await listedRows(db, ids);
    // The seed's job with a wrong date isn't stored.
    expect(full.length).toBe(7);
    expect(listed.size).toBe(full.length);
    for (const row of full)
      expect(listed.get(row.listing)).toStrictEqual({
        id: row.id,
        title: row.title,
        company: plainName(row.company),
        companySlug: companySlug(row.company),
        location: row.location,
        remote: row.remote,
        postedAt: Math.min(row.postedAt, row.firstSeenAt),
        url: row.url,
        source: row.source,
        yc: row.yc ?? null,
      });
    expect(await listedRows(db, [])).toEqual(new Map());
  });
});

describe("company names from feeds", () => {
  it("shows an HTML-escaped name as written and slugs it the same way", () => {
    expect(plainName("hims &#038; hers")).toBe("hims & hers");
    expect(plainName("Ben &amp; Jerry&#x27;s")).toBe("Ben & Jerry's");
    expect(companySlug("hims &#038; hers")).toBe(companySlug("hims & hers"));
  });
});
