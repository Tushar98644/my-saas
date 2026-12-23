import { inArray, sql } from "drizzle-orm";
import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { jobPacks } from "@/db/schema";
import { resetDb } from "@/features/auth/lib/test-helpers";
import { poolOpenings, readStoredCounts, rebuildMatchIndex } from "../match/match-index";
import {
  boardHashes,
  boardJobs,
  decodeCold,
  encodeCold,
  partJobs,
  readDocs,
  writeBoards,
} from "./packs";
import type { RawJob } from "../read/parsers";
import { searchPublicJobs } from "../companies/public-search";
import { linkedJob } from "@/features/applications/lib/links";
import { FLAG, listingId, publicJobId } from "./codes";
import { hiringReport } from "../companies/hiring-report";
import { companiesHiring } from "../companies/hiring-signals";
import { historyFor } from "./history";
import { companyDetail, companyEntries, startupSlice } from "../companies/public-pages";
import { copyRows, jobCounts, listingRows } from "../read/records";
import { changeJobs, storedJobs } from "../test-fixtures";
import { refreshSkillWeights, saveJobs, syncBoards } from "./store";
import { DEFAULT_FILTERS } from "../types";

const DAY = 24 * 60 * 60 * 1_000;
const NOW = Date.UTC(2026, 10, 9, 6);

function raw(id: string, overrides: Partial<RawJob> = {}): RawJob {
  return {
    externalId: id,
    company: "Acme",
    title: "Backend Engineer",
    location: "Berlin, Germany",
    remote: false,
    employmentType: "full_time",
    postedAt: NOW - Number(id) * DAY,
    validThrough: null,
    url: `https://job-boards.greenhouse.io/acme/jobs/${id}`,
    text: `Build services in Go and PostgreSQL on Kubernetes. Job ${id}.`,
    ...overrides,
  };
}

const JOBS = [
  raw("1"),
  raw("2", { location: "London, United Kingdom" }),
  raw("3", {
    title: "Data Scientist",
    location: "Paris, France (Hybrid)",
    text: "Python and SQL.",
  }),
  raw("4", {
    title: "Account Executive",
    location: "Remote - USA",
    remote: true,
    text: "Salesforce.",
  }),
  raw("5", { title: "Senior Backend Engineer", location: "Munich, Germany" }),
];

const QUERY = {
  skills: ["Go", "PostgreSQL", "Kubernetes", "Python"],
  families: ["engineering" as const],
  seniority: "mid" as const,
  filters: DEFAULT_FILTERS,
  weights: new Map<string, number>(),
  places: null,
};

describe("packed job store", () => {
  beforeEach(async () => {
    await resetDb();
    const db = await getDb();
    await syncBoards(db, [
      { ats: "greenhouse", token: "acme", company: "Acme" },
      { ats: "lever", token: "beta", company: "Beta" },
    ]);
    await saveJobs(db, { source: "greenhouse", board: "acme" }, JOBS, NOW, { snapshot: true });
    await saveJobs(
      db,
      { source: "lever", board: "beta" },
      [raw("6", { company: "Beta", title: "Go Developer", url: "https://jobs.lever.co/beta/6" })],
      NOW,
      { snapshot: true },
    );
    await refreshSkillWeights(db, NOW);
    await rebuildMatchIndex(db, NOW);
  });
  it("stores every job in its board's parts and reads each back", async () => {
    const db = await getDb();
    const jobs = await storedJobs(db);
    expect(jobs).toHaveLength(6);
    expect(await db.select({ board: jobPacks.board }).from(jobPacks)).toHaveLength(2);
    const rows = await listingRows(
      db,
      jobs.map((job) => job.id),
    );
    expect(rows).toHaveLength(6);
    const first = rows.find((row) => row.ext === "1")!;
    expect(first).toMatchObject({
      url: "https://job-boards.greenhouse.io/acme/jobs/1",
      title: "Backend Engineer",
      company: "Acme",
    });
    expect(first.keywords).toEqual(expect.arrayContaining(["Go", "PostgreSQL", "Kubernetes"]));
    expect((await jobCounts(db, NOW)).open).toBe(6);
  });

  it("writes a board again only when its jobs change", async () => {
    const db = await getDb();
    const sigs = async () =>
      (await db.select({ board: jobPacks.board, sig: jobPacks.sig }).from(jobPacks)).sort(
        (a, b) => a.board - b.board,
      );
    const before = await sigs();
    const acme = { source: "greenhouse" as const, board: "acme" };
    await saveJobs(db, acme, JOBS, NOW + 60_000, { snapshot: true });
    expect(await sigs()).toEqual(before);
    // Missed once it stays; missed twice it closes.
    await saveJobs(db, acme, JOBS.slice(1), NOW + DAY, { snapshot: true });
    expect((await storedJobs(db)).find((job) => job.ext === "1")?.missed).toBe(1);
    await saveJobs(db, acme, JOBS.slice(1), NOW + DAY + 60_000, { snapshot: true });
    expect((await storedJobs(db)).some((job) => job.ext === "1")).toBe(false);
    await syncBoards(db, [{ ats: "greenhouse", token: "acme", company: "Acme" }]);
    expect(await db.select({ board: jobPacks.board }).from(jobPacks)).toHaveLength(1);
  });

  it("settles a board as it writes it: one lead per opening, its copies' cities, search words", async () => {
    const db = await getDb();
    const { rows } = (await db.execute(
      sql`select flags, city, copy_cities, search from public.packed_jobs order by id`,
    )) as unknown as {
      rows: { flags: number; copy_cities: string; city: number; search: string }[];
    };
    const leads = rows.filter((row) => (row.flags & FLAG.lead) !== 0);
    const copies = rows.filter((row) => (row.flags & FLAG.copy) !== 0);
    expect(leads.length + copies.length).toBe(rows.length);
    for (const copy of copies)
      expect(leads.some((lead) => lead.copy_cities.split(" ").includes(String(copy.city)))).toBe(
        true,
      );
    expect(copies.every((copy) => copy.search === "")).toBe(true);
    expect(leads.every((lead) => lead.search.length > 0)).toBe(true);
  });

  it("searches the postings", async () => {
    const db = await getDb();
    const ext = async (q: string, remote = false) => {
      const found = await searchPublicJobs(db, { q, remote }, { limit: 10, offset: 0 });
      return { total: found.total, n: found.jobs.length };
    };
    expect((await ext("engineer")).total).toBeGreaterThan(0);
    expect(await ext("back eng")).toEqual(await ext("backend engineer"));
    expect((await ext("", true)).total).toBe(1);
    expect(await ext("nothing")).toEqual({ total: 0, n: 0 });
    const page = await searchPublicJobs(db, { q: "" }, { limit: 2, offset: 0 });
    expect(page.jobs).toHaveLength(2);
    expect(page.total).toBeGreaterThanOrEqual(2);
  });

  it("ranks openings with their copies, and finds a copy's city near", async () => {
    const db = await getDb();
    const counts = await readStoredCounts(db);
    for (const query of [
      QUERY,
      { ...QUERY, filters: { ...DEFAULT_FILTERS, workMode: "hybrid" as const } },
      { ...QUERY, filters: { ...DEFAULT_FILTERS, remote: true } },
      { ...QUERY, filters: { ...DEFAULT_FILTERS, q: "backend" } },
    ])
      expect((await poolOpenings(db, query, counts, NOW)).groups).toBeGreaterThanOrEqual(0);
    const pool = await poolOpenings(db, QUERY, counts, NOW);
    expect(pool.openings.length).toBeGreaterThan(0);
    const copies = (await storedJobs(db)).filter((job) => (job.flags & FLAG.copy) !== 0);
    expect(copies.length).toBeGreaterThan(0);
    for (const copy of copies.filter((job) => job.city > 0)) {
      const near = await poolOpenings(db, { ...QUERY, near: [copy.city] }, counts, NOW);
      expect(near.openings.some((item) => item.copies.some((row) => row.listing === copy.id))).toBe(
        true,
      );
    }
    const groups = copies.map((job) => ({ board: Math.floor(job.id / 2 ** 38), grp: job.grp }));
    expect((await copyRows(db, groups)).map((row) => row.listing).sort()).toEqual(
      copies.map((job) => job.id).sort(),
    );
  });

  it("serves the public pages, hiring lists, history and links from the packs", async () => {
    const db = await getDb();
    const [first] = await storedJobs(db);
    await changeJobs(
      db,
      (job) => job.id === first!.id,
      (job) => {
        job.url = "https://jobs.example/own/1";
      },
      { settle: true, now: NOW },
    );
    const entries = await companyEntries(db, NOW);
    expect(entries.length).toBeGreaterThan(0);
    const detail = await companyDetail(db, entries[0]!, NOW);
    expect(detail.jobs.length).toBeGreaterThan(0);
    await startupSlice(db, { kind: "all" }, NOW);
    expect((await hiringReport(db, NOW)).others.total).toBeGreaterThan(0);
    expect((await companiesHiring(db, { q: "backend" }, NOW)).companies.length).toBeGreaterThan(0);
    const ids = (await storedJobs(db)).map((job) => publicJobId(job.id));
    expect((await historyFor(db, ids, NOW)).size).toBeGreaterThanOrEqual(0);
    expect((await linkedJob(db, null, "https://jobs.example/own/1"))?.id).toBe(
      publicJobId(first!.id),
    );
  });

  it("reads back every part a call asks for, more than its cache holds, and throws for one that is gone", async () => {
    const db = await getDb();
    const [job] = await storedJobs(db);
    // The cache holds 400 parts; each of these boards is one.
    const boards = Array.from({ length: 450 }, (_, i) => 5_000 + i);
    await db.transaction((tx) =>
      writeBoards(
        tx,
        new Map(boards.map((board) => [board, [{ ...job!, id: listingId(board, "1") }]])),
      ),
    );
    const ids = boards.map((board) => listingId(board, "1"));
    // Cold, then with its last 400 parts cached.
    for (let read = 0; read < 2; read++) {
      const held = await boardJobs(db, boards);
      expect(boards.map((board) => held.get(board)!.map((job) => job.id))).toEqual(
        ids.map((id) => [id]),
      );
    }
    expect([...(await boardHashes(db, boards[0]!))]).toEqual([[ids[0], job!.hash]]);

    // A sig the cache has not seen, as after a write.
    const keys = boards.slice(0, 2).map((board) => ({ board, part: 0, sig: 1 }));
    expect(await partJobs(db, keys)).toHaveLength(2);
    await db.delete(jobPacks).where(inArray(jobPacks.board, boards.slice(0, 1)));
    await expect(
      partJobs(
        db,
        keys.map((key) => ({ ...key, sig: 2 })),
      ),
    ).rejects.toThrow(`Part ${boards[0]}:0`);
  });

  it("round-trips a part's cold bytes, the migration's plain JSON too, and reads varint postings", async () => {
    const db = await getDb();
    const jobs = (await storedJobs(db)).map((job, i) => ({
      ...job,
      code: i % 2 ? null : Uint8Array.of(i, 7),
      search: "",
    }));
    const board = Math.floor(jobs[0]!.id / 2 ** 38);
    const mine = jobs.filter((job) => Math.floor(job.id / 2 ** 38) === board);
    // Ids, dedupe keys and hashes come from the hot arrays.
    const hot = {
      ids: mine.map((job) => job.id),
      dedupes: mine.map((job) => job.dedupe),
      hashes: mine.map((job) => job.hash),
    };
    expect(decodeCold(await encodeCold(mine), hot)).toEqual(mine);
    const plain = {
      v: 0,
      ...Object.fromEntries(
        (
          [
            "posted",
            "seen",
            "valid",
            "grp",
            "occ",
            "level",
            "family",
            "minYears",
            "flags",
            "missed",
            "city",
            "ext",
            "title",
            "location",
            "places",
            "oplaces",
            "company",
            "url",
            "facts",
          ] as const
        ).map((key) => [key, mine.map((job) => job[key])]),
      ),
      skills: mine.map((job) => job.skills.join(" ")),
      code: mine.map((job) => (job.code ? Buffer.from(job.code).toString("base64") : "")),
    };
    const bytes = Buffer.concat([Buffer.of(0), Buffer.from(JSON.stringify(plain))]);
    // A part written before its posts' first lines were kept.
    expect(mine.some((job) => job.opening)).toBe(true);
    expect(decodeCold(bytes, hot)).toEqual(mine.map((job) => ({ ...job, opening: "" })));
    expect(readDocs(Uint8Array.from([0, 1, 0x81, 0x01]))).toEqual([0, 2, 132]);
  });
});
