import { sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { companies, jobPacks, packedJobs } from "@/db/schema";
import { geocode } from "@/features/jobs/lib/geo/geocode";
import { resetDb } from "@/features/auth/lib/test-helpers";
import { buildCompanies } from "./companies";
import { FLAG } from "../store/codes";
import {
  poolCompanies,
  poolOpenings,
  readStoredCounts,
  rebuildMatchIndex,
  type RebuildStats,
} from "../match/match-index";
import { nearArea, nearCityIds } from "../match/near";
import type { RawJob } from "../read/parsers";
import { refreshSkillWeights, saveJobs, syncBoards } from "../store/store";
import { changeJobs, storedJobs } from "../test-fixtures";
import { DEFAULT_FILTERS, type JobFilters } from "../types";

const DAY = 24 * 60 * 60 * 1_000;
const NOW = Date.UTC(2026, 10, 25, 6);
const ACME = { source: "greenhouse" as const, board: "acme" };
const GLOBEX = { source: "lever" as const, board: "globex" };

function raw(id: string, overrides: Partial<RawJob> = {}): RawJob {
  return {
    externalId: id,
    company: "Acme",
    title: `Backend Engineer ${id}`,
    location: "Berlin, Germany",
    remote: false,
    employmentType: "full_time",
    postedAt: NOW - DAY,
    validThrough: null,
    url: `https://job-boards.greenhouse.io/acme/jobs/${id}`,
    text: `Build services in Go and PostgreSQL on Kubernetes. Job ${id}.`,
    ...overrides,
  };
}

const QUERY = {
  skills: ["Go", "PostgreSQL", "Kubernetes"],
  families: ["engineering" as const],
  seniority: "mid" as const,
  weights: new Map<string, number>(),
  places: null,
};

const cityId = (location: string, countries: string[]) => geocode(location, countries)!.id;

async function setUp() {
  const db = await getDb();
  await syncBoards(db, [
    { ats: "greenhouse", token: "acme", company: "Acme" },
    { ats: "lever", token: "globex", company: "Globex" },
  ]);
  await saveJobs(
    db,
    ACME,
    [
      raw("1"),
      raw("2", { location: "Hybrid · Munich, Germany" }),
      raw("3", { location: "Remote - Germany", remote: true }),
    ],
    NOW,
    { snapshot: true },
  );
  await saveJobs(
    db,
    GLOBEX,
    [
      raw("g1", {
        company: "Globex",
        location: "Potsdam, Germany",
        postedAt: NOW - 40 * DAY,
        url: "https://jobs.lever.co/globex/g1",
      }),
    ],
    NOW - 40 * DAY,
    { snapshot: true },
  );
  await refreshSkillWeights(db, NOW);
  await rebuildMatchIndex(db, NOW);
  return db;
}

async function titlesWith(filters: Partial<JobFilters>) {
  const db = await getDb();
  const counts = await readStoredCounts(db);
  const pool = await poolOpenings(
    db,
    {
      ...QUERY,
      filters: { ...DEFAULT_FILTERS, ...filters },
      near: nearCityIds({ ...DEFAULT_FILTERS, ...filters }),
      area: nearArea({ ...DEFAULT_FILTERS, ...filters }),
    },
    counts,
    NOW,
  );
  return pool.openings.map((opening) => opening.row.title).sort();
}

describe("job cities and companies", () => {
  beforeEach(async () => {
    await resetDb();
  });

  it("reads each job's city at ingest and keeps a row per company", async () => {
    const db = await setUp();
    const rows = await storedJobs(db);
    const byExt = new Map(rows.map((row) => [row.ext.split(":").at(-1), row.city]));
    expect(byExt.get("1")).toBe(cityId("Berlin", ["DE"]));
    expect(byExt.get("2")).toBe(cityId("Munich", ["DE"]));
    expect(byExt.get("3")).toBe(0);

    const stored = await db.select().from(companies).orderBy(companies.board);
    expect(stored.map((row) => [row.name, row.roles, row.remote, row.hybrid])).toEqual([
      ["Acme", 3, 1, 1],
      ["Globex", 1, 0, 0],
    ]);
    // Berlin and Munich have a job each: the tie goes to the city of the lower id.
    const [firstCity] = rows
      .filter((row) => row.city > 0 && !row.ext.endsWith("g1"))
      .sort((a, b) => a.id - b.id);
    expect(stored[0]?.city).toBe(firstCity?.city);
  });

  it("fills the city of a stored job on the next rebuild, once", async () => {
    const db = await setUp();
    await changeJobs(
      db,
      () => true,
      (job) => {
        job.city = 0;
      },
    );
    // A change the ingest didn't write (here, by hand) reaches the jobs on the full build (weekly, or asked).
    await rebuildMatchIndex(db, NOW, { full: true });
    const [filled] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(packedJobs)
      .where(sql`${packedJobs.city} <> 0`);
    expect(filled?.n).toBe(3);
    // Every write of a part draws it a new sig.
    const parts = () =>
      db
        .select({ board: jobPacks.board, part: jobPacks.part, sig: jobPacks.sig })
        .from(jobPacks)
        .orderBy(jobPacks.board, jobPacks.part);
    const before = await parts();
    // The daily build after it reads nothing new and rewrites no job.
    await rebuildMatchIndex(db, NOW);
    expect(await parts()).toEqual(before);
  });

  it("reads only the openings written since the last build on other days, and counts every job", async () => {
    const db = await setUp();
    const runs: RebuildStats[] = [];
    const onDone = (stats: RebuildStats) => runs.push(stats);
    // Nothing written since: no job is read, only the companies' tallies (2 rows).
    await rebuildMatchIndex(db, NOW, { onDone });
    expect(runs.at(-1)).toMatchObject({ full: false, read: 2, written: 0, matchable: 4 });

    // A new job: its board's write settled it (it leads its opening), so the build reads and writes no job; the
    // counts cover all five.
    await saveJobs(
      db,
      ACME,
      [
        raw("1"),
        raw("2", { location: "Hybrid · Munich, Germany" }),
        raw("3", { location: "Remote - Germany", remote: true }),
        raw("4", { title: "Platform Engineer" }),
      ],
      NOW,
      { snapshot: true },
    );
    await rebuildMatchIndex(db, NOW, { onDone });
    expect(runs.at(-1)).toMatchObject({ full: false, read: 2, written: 0, matchable: 5 });
    const [dirty] = await db
      .select({ n: sql<number>`count(*)::int` })
      .from(packedJobs)
      .where(
        sql`(${packedJobs.flags} & ${FLAG.dirty}) <> 0 or (${packedJobs.flags} & ${FLAG.lead}) = 0`,
      );
    expect(dirty?.n).toBe(0);
    expect(await readStoredCounts(db)).toMatchObject({ openJobs: 5, matchable: 5 });
    const [acme] = await db.select().from(companies).orderBy(companies.board).limit(1);
    expect(acme?.roles).toBe(4);

    // On the 1st of the month (UTC), or when asked, every job is read.
    const first = Date.UTC(2026, 11, 1, 6);
    await rebuildMatchIndex(db, first, { onDone });
    expect(runs.at(-1)).toMatchObject({ full: true, read: 5 + 2, written: 0 });
  });

  it("filters by distance, work mode and hiring now", async () => {
    await setUp();
    const berlin = cityId("Berlin", ["DE"]);
    expect(await titlesWith({ near: { city: berlin, lat: null, lng: null, km: 50 } })).toEqual([
      "Backend Engineer 1",
      "Backend Engineer g1",
    ]);
    expect(await titlesWith({ near: { city: null, lat: 48.14, lng: 11.58, km: 10 } })).toEqual([
      "Backend Engineer 2",
    ]);
    // A city with no distance keeps its own jobs; a state keeps every city in it.
    expect(await titlesWith({ near: { city: berlin, lat: null, lng: null, km: null } })).toEqual([
      "Backend Engineer 1",
    ]);
    expect(await titlesWith({ area: { country: "DE", admin: "02" } })).toEqual([
      "Backend Engineer 2",
    ]);
    expect(await titlesWith({ area: { country: "DE", admin: "11" } })).toEqual([
      "Backend Engineer g1",
    ]);
    expect(await titlesWith({ workMode: "hybrid" })).toEqual(["Backend Engineer 2"]);
    expect(await titlesWith({ workMode: "onsite" })).toEqual([
      "Backend Engineer 1",
      "Backend Engineer g1",
    ]);
    expect(await titlesWith({ hiring: true })).toEqual([
      "Backend Engineer 1",
      "Backend Engineer 2",
      "Backend Engineer 3",
    ]);
  });

  it("keeps only startups' jobs when asked, from the seed's startup flag", async () => {
    const db = await setUp();
    expect(await titlesWith({ startup: true })).toEqual([]);
    await syncBoards(db, [
      { ats: "greenhouse", token: "acme", company: "Acme" },
      { ats: "lever", token: "globex", company: "Globex", startup: true, yc: "W24" },
    ]);
    expect(await titlesWith({ startup: true })).toEqual(["Backend Engineer g1"]);
    const pool = await poolOpenings(
      db,
      { ...QUERY, filters: { ...DEFAULT_FILTERS, startup: true }, near: null, area: null },
      await readStoredCounts(db),
      NOW,
    );
    expect(pool.openings.map(({ row }) => [row.startup, row.yc])).toEqual([[true, "W24"]]);
  });

  it("keeps a state's jobs that name it but no city", async () => {
    const db = await getDb();
    await syncBoards(db, [{ ats: "greenhouse", token: "acme", company: "Acme" }]);
    await saveJobs(
      db,
      ACME,
      [
        raw("ca1", { location: "California, United States" }),
        raw("ca2", { location: "Remote - California", remote: true }),
        raw("ca3", { location: "Remote, CA", remote: true }),
        raw("ca4", { location: "San Jose, CA" }),
        raw("tx1", { location: "Texas, US" }),
        raw("us1", { location: "Remote - US", remote: true }),
        raw("on1", { location: "Remote (Ontario)", remote: true }),
        raw("or1", { location: "Remote OR Hybrid, US", remote: true }),
      ],
      NOW,
      { snapshot: true },
    );
    await refreshSkillWeights(db, NOW);
    await rebuildMatchIndex(db, NOW);
    expect(await titlesWith({ area: { country: "US", admin: "CA" } })).toEqual([
      "Backend Engineer ca1",
      "Backend Engineer ca2",
      "Backend Engineer ca3",
      "Backend Engineer ca4",
    ]);
    expect(await titlesWith({ area: { country: "US", admin: "TX" } })).toEqual([
      "Backend Engineer tx1",
    ]);
    expect(await titlesWith({ area: { country: "CA", admin: "08" } })).toEqual([
      "Backend Engineer on1",
    ]);
    expect(await titlesWith({ area: { country: "US", admin: "OR" } })).toEqual([]);
  });

  it("counts a list's openings by company and city for the map", async () => {
    const db = await setUp();
    const { companies: found, openings } = await poolCompanies(
      db,
      { ...QUERY, filters: DEFAULT_FILTERS },
      await readStoredCounts(db),
      NOW,
    );
    expect(openings).toBe(4);
    expect(found.map((row) => [row.company, row.city, row.roles]).sort()).toEqual(
      [
        ["", cityId("Berlin", ["DE"]), 1],
        ["", cityId("Munich", ["DE"]), 1],
        ["", 0, 1],
        ["", cityId("Potsdam", ["DE"]), 1],
      ].sort(),
    );
  });

  it("names a company by its most used spelling and its city by most jobs", () => {
    const member = (board: number, company: string, city: number, lead = true) => ({
      board,
      company,
      city,
      location: "",
      remote: false,
      lead,
      newest: 10,
    });
    const rows = buildCompanies(
      [member(1, "", 5), member(1, "", 5), member(2, "ACME", 7), member(1, "", 7, false)],
      new Map([
        [1, "Acme"],
        [2, "Feed"],
      ]),
    );
    expect(rows).toEqual([
      expect.objectContaining({ board: 1, company: "", name: "Acme", city: 5, roles: 3 }),
      expect.objectContaining({ board: 2, company: "ACME", name: "Acme", city: 5, roles: 3 }),
    ]);
  });
});
