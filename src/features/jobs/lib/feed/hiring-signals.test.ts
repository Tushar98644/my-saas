import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { resetDb } from "@/features/auth/lib/test-helpers";
import { FLAG, toMinutes } from "./codes";
import { companiesHiring, HIRING_SIGNALS_LIMITS } from "./hiring-signals";
import { rebuildMatchIndex } from "./match-index";
import type { RawJob } from "./parsers";
import { refreshSkillWeights, saveJobs, syncBoards } from "./store";
import { changeJobs } from "./test-fixtures";
import type { BoardSeed, BoardSource } from "./types";

const DAY = 24 * 60 * 60 * 1_000;
const NOW = Date.UTC(2026, 10, 28, 6);
const POST = "Build data pipelines in Python, Spark and Airflow.";

function raw(id: string, overrides: Partial<RawJob> = {}): RawJob {
  return {
    externalId: id,
    company: "Acme",
    title: "Data Engineer",
    location: "Berlin, Germany",
    remote: false,
    employmentType: "full_time",
    postedAt: NOW - DAY,
    validThrough: null,
    url: `https://example.com/jobs/${id}`,
    text: `${POST} Job ${id}.`,
    ...overrides,
  };
}

// syncBoards closes every board it isn't given, so each call passes every board seeded so far.
let seeded: BoardSeed[] = [];

async function board(ats: BoardSource, token: string, company: string, list: RawJob[]) {
  const db = await getDb();
  seeded = [...seeded, { ats, token, company }];
  await syncBoards(db, seeded);
  await saveJobs(db, { source: ats, board: token }, list, NOW, { snapshot: true });
  return db;
}

async function feed(source: "himalayas" | "remoteok", list: RawJob[]) {
  const db = await getDb();
  await saveJobs(db, { source, board: "" }, list, NOW, { snapshot: false });
}

// Searches read the postings the daily build makes, so each one builds them first.
async function hiring(q: string, remote = false) {
  const db = await getDb();
  await rebuildMatchIndex(db, NOW);
  return companiesHiring(db, { q, remote }, NOW);
}

describe("companiesHiring", () => {
  beforeEach(async () => {
    seeded = [];
    await resetDb();
  });

  it("counts each company's matching openings, most first, with a few titles, its board and source", async () => {
    await board("greenhouse", "acme", "Acme", [
      raw("a1"),
      raw("a2", { title: "Senior Data Engineer", postedAt: NOW - 2 * DAY }),
      raw("a3", { title: "Data Engineer", location: "Paris, France", postedAt: NOW - 3 * DAY }),
      raw("a4", { title: "Analytics Data Engineer", postedAt: NOW - 4 * DAY }),
      raw("a5", { title: "Staff Data Engineer", postedAt: NOW - 5 * DAY }),
      raw("a6", { title: "Account Executive", text: "Sell with Salesforce." }),
    ]);
    await board("lever", "beta", "Beta", [raw("b1", { company: "Beta" })]);
    const found = await hiring("data engineer");
    expect(found).toEqual({
      totalCompanies: 2,
      companies: [
        {
          company: "Acme",
          roles: 5,
          titles: ["Data Engineer", "Senior Data Engineer", "Analytics Data Engineer"],
          careersUrl: "https://job-boards.greenhouse.io/acme",
          source: "greenhouse",
        },
        {
          company: "Beta",
          roles: 1,
          titles: ["Data Engineer"],
          careersUrl: "https://jobs.lever.co/beta",
          source: "lever",
        },
      ],
    });
    expect(JSON.stringify(found)).not.toContain("pipelines");
    expect(JSON.stringify(found)).not.toContain("example.com");
    expect((await hiring("airflow")).companies.map((row) => row.company)).toEqual(["Acme", "Beta"]);
    expect((await hiring("account")).companies).toMatchObject([{ company: "Acme", roles: 1 }]);
    expect(await hiring("nurse")).toEqual({ companies: [], totalCompanies: 0 });
  });

  it("counts only openings first posted in the last 30 days, never general applications", async () => {
    const db = await board("ashby", "acme", "Acme", [
      raw("new"),
      raw("old", { title: "Lead Data Engineer" }),
      raw("pool", { title: "Data Engineer Talent Pool" }),
    ]);
    await changeJobs(
      db,
      (job) => job.ext === "old",
      (job) => {
        job.posted = toMinutes(NOW - 31 * DAY);
        job.seen = toMinutes(NOW - 31 * DAY);
      },
      { settle: true, now: NOW },
    );
    await changeJobs(
      db,
      (job) => job.ext === "pool",
      (job) => {
        job.flags |= FLAG.evergreen;
      },
      { settle: true, now: NOW },
    );
    expect(HIRING_SIGNALS_LIMITS.days).toBe(30);
    expect((await hiring("data")).companies).toEqual([
      expect.objectContaining({ company: "Acme", roles: 1, titles: ["Data Engineer"] }),
    ]);
  });

  it("gives a company on two systems a row per board, so titles stay with the board that lists them", async () => {
    await board("lever", "kavak", "Kavak", [
      raw("l1", { company: "Kavak" }),
      raw("l2", { company: "Kavak", title: "Senior Data Engineer", postedAt: NOW - 2 * DAY }),
    ]);
    await board("workday", "kavak.wd10/External_Career_KAVAK_MX", "Kavak", [
      raw("w1", { company: "Kavak", title: "Lead Data Engineer" }),
    ]);
    const found = await hiring("data engineer");
    expect(found.totalCompanies).toBe(2);
    expect(found.companies).toEqual([
      expect.objectContaining({
        company: "Kavak",
        roles: 2,
        titles: ["Data Engineer", "Senior Data Engineer"],
        careersUrl: "https://jobs.lever.co/kavak",
        source: "lever",
      }),
      expect.objectContaining({
        company: "Kavak",
        roles: 1,
        titles: ["Lead Data Engineer"],
        careersUrl: expect.stringContaining("External_Career_KAVAK_MX"),
        source: "workday",
      }),
    ]);
  });

  it("leaves out third-party feeds and boards with no careers page to link", async () => {
    await board("greenhouse", "acme", "Acme", [raw("a1")]);
    await feed("himalayas", [raw("https://himalayas.app/j/1", { company: "Feedco" })]);
    await feed("remoteok", [raw("https://remoteok.com/j/1", { company: "Okco" })]);
    await board("jobvite", "qX49Vfwg", "Vitco", [raw("v1", { company: "Vitco" })]);
    const found = await hiring("data engineer");
    expect(found.companies.map((row) => row.company)).toEqual(["Acme"]);
    expect(found.totalCompanies).toBe(1);
  });

  it("counts an opening once however many cities it is posted in, and keeps remote ones on request", async () => {
    const text = "Own data pipelines in Python and Spark.\nThis role is based in {place}.";
    const db = await board("greenhouse", "acme", "Acme", [
      raw("uk", { location: "London, United Kingdom", text: text.replace("{place}", "London") }),
      raw("us", {
        location: "Remote · United States",
        remote: true,
        text: text.replace("{place}", "New York"),
      }),
    ]);
    await board("workable", "beta", "Beta", [raw("b1", { company: "Beta" })]);
    await refreshSkillWeights(db, NOW);
    await rebuildMatchIndex(db, NOW);
    expect((await hiring("data engineer")).companies).toMatchObject([
      { company: "Acme", roles: 1 },
      { company: "Beta", roles: 1, careersUrl: "https://apply.workable.com/beta/" },
    ]);
    expect((await hiring("data engineer", true)).companies).toMatchObject([
      { company: "Acme", roles: 1 },
    ]);
  });

  it("caps the list at 15 companies and still reports how many matched", async () => {
    const db = await getDb();
    const seeds = Array.from({ length: 17 }, (_, i) => ({
      ats: "greenhouse" as const,
      token: `co${i}`,
      company: `Company ${String(i).padStart(2, "0")}`,
    }));
    await syncBoards(db, seeds);
    for (const [i, seed] of seeds.entries())
      await saveJobs(
        db,
        { source: "greenhouse", board: seed.token },
        Array.from({ length: i < 2 ? 2 : 1 }, (_, n) =>
          raw(`${seed.token}-${n}`, {
            company: seed.company,
            location: n === 0 ? "Berlin, Germany" : "Munich, Germany",
            // Two roles, not one opening in two cities.
            ...(n === 1 && { title: "Senior Data Engineer" }),
            postedAt: NOW - (i + 1) * DAY,
          }),
        ),
        NOW,
        { snapshot: true },
      );
    const found = await hiring("data");
    expect(found.totalCompanies).toBe(17);
    expect(found.companies).toHaveLength(HIRING_SIGNALS_LIMITS.companies);
    expect(found.companies.slice(0, 3).map((row) => [row.company, row.roles])).toEqual([
      ["Company 00", 2],
      ["Company 01", 2],
      ["Company 02", 1],
    ]);
  });
});
