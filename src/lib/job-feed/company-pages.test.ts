import { beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { publicCompanyPages } from "@/db/schema";
import { resetDb } from "@/lib/auth/test-helpers";
import { buildCompanyPages, readCompanyPage } from "./company-pages";
import * as publicPages from "./public-pages";
import { saveJobs, syncBoards } from "./store";
import type { RawJob } from "./parsers";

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

describe("the company page rows", () => {
  beforeEach(resetDb);

  it("stores each company's page with its places already named and only what the page shows", async () => {
    const db = await seed();
    expect(await readCompanyPage(db, "rocket-labs")).toBeNull();
    const built = await buildCompanyPages(db, NOW);
    expect(built).toEqual({ companies: 2, written: 2, failed: [], error: null, deleted: 0 });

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
    expect(Object.keys(rocket ?? {})).not.toContain("names");
    expect(Object.keys(rocket ?? {})).not.toContain("boards");
    expect(await readCompanyPage(db, "no-such-company")).toBeNull();
  });

  it("removes a company with no open job left and counts what it wrote", async () => {
    const db = await seed();
    await db.insert(publicCompanyPages).values({
      slug: "gone-co",
      data: { slug: "gone-co" } as never,
      builtAt: new Date(NOW - DAY),
    });

    const built = await buildCompanyPages(db, NOW);
    expect(built).toMatchObject({ companies: 2, written: 2, deleted: 1 });
    expect(await readCompanyPage(db, "gone-co")).toBeNull();

    // A second run rewrites every row and has nothing left to remove.
    expect(await buildCompanyPages(db, NOW + 1_000)).toMatchObject({ written: 2, deleted: 0 });
  });

  it("never lets a run that started earlier replace a newer row", async () => {
    const db = await seed();
    await buildCompanyPages(db, NOW);
    await buildCompanyPages(db, NOW - 60_000);
    const rows = await db.select({ builtAt: publicCompanyPages.builtAt }).from(publicCompanyPages);
    expect(rows.map((row) => row.builtAt.getTime())).toEqual([NOW, NOW]);
  });

  it("keeps yesterday's page for a company whose read failed, so it never turns into a 404", async () => {
    const db = await seed();
    await buildCompanyPages(db, NOW);
    const read = publicPages.companyDetail;
    const flaky = vi
      .spyOn(publicPages, "companyDetail")
      .mockImplementation((database, entry, now) =>
        entry.boards.length > 0 && entry.names.includes("BigCo")
          ? Promise.reject(new Error("statement timeout"))
          : read(database, entry, now),
      );
    try {
      const built = await buildCompanyPages(db, NOW + 1_000);
      expect(built).toMatchObject({
        written: 1,
        failed: ["bigco"],
        error: "statement timeout",
        deleted: 0,
      });
      expect(await readCompanyPage(db, "bigco")).toMatchObject({ name: "BigCo", jobs: 1 });
    } finally {
      flaky.mockRestore();
    }
  });

  it("reports the database's own reason for a failed read, on one line, without the query's params", async () => {
    const db = await seed();
    const read = publicPages.companyDetail;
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
    }
  });
});
