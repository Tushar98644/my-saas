import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { resetDb } from "@/features/auth/lib/test-helpers";
import { cityById } from "@/features/jobs/lib/geo/cities";
import { reportCsv, sharePercent } from "@/content/hiring-report";
import { hiringReport, placeTallies } from "./hiring-report";
import { saveJobs, syncBoards } from "./store";
import type { RawJob } from "./parsers";

const DAY = 24 * 60 * 60 * 1_000;
const NOW = Date.now();
const NEW_YORK = 5_128_581;
const SAN_FRANCISCO = 5_391_959;
const BERLIN = 2_950_159;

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
    job("r3", "Product Designer", "San Francisco, CA, Hybrid", false, 10),
    job("r4", "Old Engineer", "San Francisco, CA", false, 120),
  ]);
  await save("greenhouse", "tiny", [job("t1", "Staff Account Executive", "Berlin, Germany")]);
  await save("greenhouse", "bigco", [
    job("b1", "Software Engineer", "London, UK"),
    job("b2", "Data Analyst", "Remote", true),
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

describe("the startup hiring report", () => {
  beforeEach(resetDb);

  it("counts startup jobs against every other company's, from the jobs public pages may show", async () => {
    const report = await hiringReport(await seed(), NOW);
    expect(report.boards).toBe(2);
    expect(report.startups).toMatchObject({
      total: 4,
      companies: 2,
      remote: 1,
      yc: 3,
      ycCompanies: 1,
      newWeek: 3,
      withCity: 3,
    });
    expect(report.startups.families).toEqual([
      { key: "engineering", n: 2 },
      expect.objectContaining({ n: 1 }),
      expect.objectContaining({ n: 1 }),
    ]);
    expect(report.startups.levels).toEqual([
      { key: "mid", n: 2 },
      { key: "senior", n: 1 },
      { key: "lead", n: 1 },
    ]);
    expect(report.others).toMatchObject({ total: 2, companies: 1, remote: 1, newWeek: 2 });
    expect(report.companies).toEqual([
      { name: "Rocket Labs, Inc.", slug: "rocket-labs", yc: "W24", n: 3 },
      { name: "Tiny", slug: "tiny", yc: null, n: 1 },
    ]);
    expect(report.cities).toEqual([
      { key: SAN_FRANCISCO, n: 2 },
      { key: BERLIN, n: 1 },
    ]);
    expect(report.countries).toEqual([
      { key: "US", n: 2 },
      { key: "DE", n: 1 },
    ]);
  });

  it("reads an empty index as zeros", async () => {
    const report = await hiringReport(await getDb(), NOW);
    expect(report.startups.total).toBe(0);
    expect(report.others.total).toBe(0);
    expect(report.companies).toEqual([]);
    expect(report.countries).toEqual([]);
  });

  it("sums cities into countries and drops ids GeoNames doesn't know", () => {
    expect(cityById(NEW_YORK)?.country).toBe("US");
    const places = placeTallies([
      { key: BERLIN, n: 4 },
      { key: NEW_YORK, n: 3 },
      { key: SAN_FRANCISCO, n: 2 },
      { key: 1, n: 50 },
    ]);
    expect(places.cities.map((city) => city.key)).toEqual([BERLIN, NEW_YORK, SAN_FRANCISCO]);
    expect(places.countries).toEqual([
      { key: "US", n: 5 },
      { key: "DE", n: 4 },
    ]);
  });

  it("writes every table as one CSV, dated, with shares of each group's own jobs", async () => {
    const report = await hiringReport(await seed(), NOW);
    const csv = reportCsv({ ...report, builtAt: NOW });
    const day = new Date(NOW).toISOString().slice(0, 10);
    const lines = csv.trim().split("\n");
    expect(lines[0]).toBe("as_of,table,group,item,jobs,share_pct");
    expect(lines).toContain(`${day},summary,startups,Open startup jobs,4,`);
    expect(lines).toContain(`${day},roles,startups,Engineering,2,50`);
    expect(lines).toContain(`${day},roles,other_companies,Engineering,1,50`);
    expect(lines).toContain(`${day},top_startups,startups,"Rocket Labs, Inc.",3,75`);
    expect(lines).toContain(`${day},cities,startups,"San Francisco, United States",2,50`);
    expect(lines).toContain(`${day},countries,startups,Germany,1,25`);
    expect(lines).toContain(`${day},remote,other_companies,Remote,1,50`);
  });

  it("keeps a company name from running as a spreadsheet formula", () => {
    const csv = reportCsv({
      boards: 1,
      startups: { ...emptySide(1), yc: 0, ycCompanies: 0 },
      others: emptySide(0),
      companies: [{ name: "=HYPERLINK(1)", slug: "hyperlink-1", yc: null, n: 1 }],
      cities: [],
      countries: [],
      builtAt: NOW,
    });
    expect(csv).toContain(",'=HYPERLINK(1),1,");
    expect(sharePercent(1, 3)).toBe(33.3);
    expect(sharePercent(1, 0)).toBe(0);
  });
});

function emptySide(total: number) {
  return { total, companies: total, remote: 0, newWeek: 0, withCity: 0, families: [], levels: [] };
}
