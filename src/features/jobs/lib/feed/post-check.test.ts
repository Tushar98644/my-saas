import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { resetDb } from "@/features/auth/lib/test-helpers";
import { FLAG, toMinutes } from "./codes";
import type { RawJob } from "./parsers";
import {
  compareSkills,
  comparePost,
  compareYears,
  levelOf,
  PostCheckRequestSchema,
  readPost,
  similarPool,
} from "./post-check";
import { POST_CHECK_LIMITS } from "./post-check-types";
import { saveJobs, syncBoards } from "./store";
import { changeJobs } from "./test-fixtures";

const DAY = 24 * 60 * 60 * 1_000;
const NOW = Date.UTC(2026, 10, 20, 6);
const STACK = "Build services in Go and PostgreSQL on Kubernetes.";

function raw(id: string, overrides: Partial<RawJob> = {}): RawJob {
  return {
    externalId: id,
    company: "Acme",
    title: "Backend Engineer",
    location: `Remote - Region ${id}`,
    remote: true,
    employmentType: "full_time",
    postedAt: NOW - DAY,
    validThrough: null,
    url: `https://job-boards.greenhouse.io/acme/jobs/${id}`,
    text: `${STACK} Job ${id}.`,
    ...overrides,
  };
}

const years = (n: number) => ` You have ${n}+ years of experience.`;

async function seed(list: RawJob[]) {
  const db = await getDb();
  await syncBoards(db, [{ ats: "greenhouse", token: "acme", company: "Acme" }]);
  await saveJobs(db, { source: "greenhouse", board: "acme" }, list, NOW, { snapshot: true });
  return db;
}

describe("readPost", () => {
  it("reads the family, level, years and skills as ingest does", () => {
    expect(
      readPost(
        "Senior Backend Engineer",
        "You have 5+ years of experience building services in Go and PostgreSQL.",
      ),
    ).toMatchObject({
      family: "engineering",
      level: "senior",
      minYears: 5,
      skills: expect.arrayContaining(["Go", "PostgreSQL"]),
    });
  });

  it("names no years when the post names none, and reads interns as entry level", () => {
    expect(readPost("Backend Engineer", STACK)).toMatchObject({ level: "mid", minYears: null });
    expect(readPost("Software Engineering Intern", "").level).toBe("entry");
  });

  it("groups each seniority into its level", () => {
    expect(levelOf("intern")).toBe("entry");
    expect(levelOf("junior")).toBe("entry");
    expect(levelOf("mid")).toBe("mid");
    expect(levelOf("senior")).toBe("senior");
    expect(levelOf("lead")).toBe("lead");
    expect(levelOf("director")).toBe("lead");
  });
});

describe("the request", () => {
  it("needs a title and keeps the post within the page's limit", () => {
    expect(PostCheckRequestSchema.safeParse({ title: " " }).success).toBe(false);
    expect(PostCheckRequestSchema.parse({ title: " Designer " })).toEqual({
      title: "Designer",
      post: "",
    });
    const long = "x".repeat(POST_CHECK_LIMITS.postChars + 1);
    expect(PostCheckRequestSchema.safeParse({ title: "Designer", post: long }).success).toBe(false);
    expect(PostCheckRequestSchema.safeParse({ title: "Designer", family: "pets" }).success).toBe(
      false,
    );
  });
});

// Index is the minimum years asked; 0 is a post naming none.
const HISTOGRAM = [10, 5, 5, 6, 4, 10, ...Array.from({ length: 15 }, () => 0)];

describe("compareYears", () => {
  it("gives the shares, the median of those naming a minimum and the share asking as much", () => {
    expect(compareYears(HISTOGRAM, 4)).toEqual({
      naming: 75,
      median: 3,
      buckets: { upToOne: 38, two: 13, threeToFour: 25, fivePlus: 25 },
      atLeastAsked: 35,
    });
  });

  it("shows nothing below the minimum sample, and no median when too few name one", () => {
    expect(compareYears([29, ...Array.from({ length: 20 }, () => 0)], 2)).toBeNull();
    const few = [31, 2, 3, ...Array.from({ length: 18 }, () => 0)];
    expect(compareYears(few, null)).toMatchObject({ median: null, atLeastAsked: null });
  });

  it("reads an ask past 20 years as 20", () => {
    const top = [30, ...Array.from({ length: 19 }, () => 0), 3];
    expect(compareYears(top, 25)?.atLeastAsked).toBe(9);
  });
});

describe("compareSkills", () => {
  it("keeps the common ones, most common first, and marks those the post names", () => {
    const pool = {
      total: 100,
      skills: [
        ["Go", 80],
        ["PostgreSQL", 60],
        ["Kubernetes", 40],
        ["Rust", 9],
      ] as [string, number][],
    };
    expect(compareSkills(pool, ["go"])).toEqual([
      { name: "Go", share: 80, named: true },
      { name: "PostgreSQL", share: 60, named: false },
      { name: "Kubernetes", share: 40, named: false },
    ]);
  });

  it("shows at most the configured number", () => {
    const skills = Array.from({ length: 30 }, (_, n): [string, number] => [`S${n}`, 50]);
    expect(compareSkills({ total: 60, skills }, [])).toHaveLength(POST_CHECK_LIMITS.commonSkills);
  });
});

describe("comparePost", () => {
  const read = readPost("Backend Engineer", `${STACK}${years(4)}`);

  it("gives no numbers at all below the minimum sample", () => {
    const pool = { total: 29, years: HISTOGRAM, skills: [["Go", 29]] as [string, number][] };
    expect(comparePost(read, "engineering", "mid", pool)).toEqual({
      family: "engineering",
      level: "mid",
      similar: null,
      years: null,
      skills: [],
    });
  });

  it("compares years and skills once the sample is big enough", () => {
    const pool = { total: 40, years: HISTOGRAM, skills: [["Rust", 20]] as [string, number][] };
    expect(comparePost(read, "engineering", "mid", pool)).toMatchObject({
      similar: 40,
      years: { atLeastAsked: 35 },
      skills: [{ name: "Rust", share: 50, named: false }],
    });
  });
});

describe("similarPool", () => {
  beforeEach(resetDb);

  it("counts open jobs of the family and level once each, never Himalayas, general or stale ones", async () => {
    const db = await seed([
      // Each post's own words (numbers and places don't count), so no save takes one for a copy of another.
      raw("1", { text: `${STACK}${years(2)} Job one.` }),
      raw("2", { text: `${STACK}${years(3)} Job two.` }),
      raw("3", { text: `${STACK}${years(3)} Job three.` }),
      raw("4", { text: `${STACK}${years(7)} Job four.` }),
      raw("5", { text: `Build services in Go. Job five.` }),
      raw("6", { text: `${STACK} Job six.` }),
      raw("senior", { title: "Senior Backend Engineer" }),
      raw("data", { title: "Data Analyst", text: "Report in SQL and Tableau." }),
      raw("general", { title: "Backend Engineer - General Application" }),
      raw("stale", { text: `${STACK} Job seven.` }),
      raw("copy", { text: `${STACK} Job eight.` }),
    ]);
    const himalayas = "https://himalayas.app/companies/beta/jobs/backend-engineer";
    await saveJobs(
      db,
      { source: "himalayas", board: "" },
      [raw(himalayas, { company: "Beta", url: himalayas })],
      NOW,
      { snapshot: false },
    );
    await changeJobs(
      db,
      (job) => job.ext === "stale",
      (job) => {
        job.posted = toMinutes(NOW - 91 * DAY);
        job.seen = toMinutes(NOW - 91 * DAY);
      },
    );
    await changeJobs(
      db,
      (job) => job.ext === "copy",
      (job) => {
        job.flags |= FLAG.copy;
      },
    );

    const pool = await similarPool(db, "engineering", "mid", NOW);
    expect(pool.total).toBe(6);
    expect(pool.years.slice(0, 8)).toEqual([2, 0, 1, 2, 0, 0, 0, 1]);
    expect(pool.years).toHaveLength(21);
    expect(pool.skills).toEqual([
      ["Go", 6],
      ["PostgreSQL", 5],
      ["Kubernetes", 5],
    ]);
    expect((await similarPool(db, "engineering", "senior", NOW)).total).toBe(1);
    expect((await similarPool(db, "data", "mid", NOW)).total).toBe(1);
    expect((await similarPool(db, "design", "mid", NOW)).total).toBe(0);
  });
});
