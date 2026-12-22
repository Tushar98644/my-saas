import { readFileSync } from "node:fs";
import { mkdir, mkdtemp, readdir, rm, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { getDb, type Db } from "@/db/client";
import { jobPacks, jobPosts } from "@/db/schema";
import { resetDb } from "@/features/auth/lib/test-helpers";
import { tradeTitles } from "../match/title-vectors-ci";
import { unpackPost } from "../store/post-bytes";
import { saveJobs, syncBoards } from "../store/store";
import { storedJobs } from "../test-fixtures";
import {
  applyCollected,
  collectFiles,
  COLLECTORS,
  endRecord,
  fileSink,
  RowsLostError,
} from "./collect";
import type { RawJob } from "./parsers";
import { fullReadDay } from "./workday";

const DAY = 24 * 60 * 60 * 1_000;
const NOW = Date.now();
const SEEDS = [
  { ats: "greenhouse" as const, token: "acme", company: "Acme" },
  { ats: "lever" as const, token: "beta", company: "Beta" },
];
// The line on every post is the employer's own: a whole board's read leaves it out of each.
const ABOUT =
  "Acme builds a very large machine that everybody in the world has heard about already.";

const raw = (id: string, title: string, text: string, company = "Acme"): RawJob => ({
  externalId: id,
  company,
  title,
  location: "Berlin, Germany",
  remote: false,
  employmentType: "full_time",
  postedAt: NOW - 2 * DAY,
  validThrough: null,
  url: `https://jobs.example.com/${company.toLowerCase()}/${id}`,
  text: `${ABOUT}\n${text}`,
});
const board = (last: RawJob[]) => [
  raw("1", "Backend Engineer", "Go and PostgreSQL. You have 3+ years of experience."),
  raw("2", "Account Executive", "Sell with Salesforce. The pay is $90,000 to $120,000 a year."),
  raw("3", "Data Engineer", "Python and Spark."),
  raw("4", "Nurse", "Night shifts."),
  ...last,
];
const READS = [
  {
    at: NOW - DAY,
    raws: board([
      raw("5", "Data Engineer", `With Airflow. ${"It runs all night. ".repeat(9)}The end.`),
    ]),
  },
  // One changed, one new, one gone, the rest as they were.
  {
    at: NOW,
    raws: [
      raw("1", "Senior Backend Engineer", "Go and Rust. You have 8+ years of experience."),
      ...board([raw("6", "Welder", "Weld.")]).slice(1),
    ],
  },
];
const FEED = [raw("f1", "Backend Engineer", "Remote work on Kubernetes.", "Gamma")];

async function everything(db: Db) {
  const jobs = await storedJobs(db);
  const extOf = new Map(jobs.map((job) => [job.id, job.ext]));
  const posts = await db.select().from(jobPosts);
  return {
    jobs: jobs.map((job) => ({ ...job, id: 0 })).sort((a, b) => (a.ext < b.ext ? -1 : 1)),
    posts: posts
      .map((row) => [extOf.get(row.id), unpackPost(row.br, row.text)])
      .sort((a, b) => (a[0]! < b[0]! ? -1 : 1)),
  };
}

describe("the collectors' files", () => {
  let dir = "";
  beforeAll(async () => {
    dir = await mkdtemp(path.join(os.tmpdir(), "collect-"));
  });
  afterAll(() => rm(dir, { recursive: true, force: true }));
  beforeEach(resetDb);

  it("save what reading straight into the database saves, and carry no more of a post than its first lines", async () => {
    const db = await getDb();
    const scope = { source: "greenhouse" as const, board: "acme" };
    const feed = { source: "remoteok" as const, board: "" };
    await syncBoards(db, SEEDS);
    for (const { at, raws } of READS) await saveJobs(db, scope, raws, at, { snapshot: true });
    await saveJobs(db, feed, FEED, NOW, { snapshot: false });
    const direct = await everything(db);
    expect(direct.jobs.length).toBeGreaterThan(5);
    expect(direct.posts.length).toBeGreaterThan(0);

    await resetDb();
    await syncBoards(db, SEEDS);
    for (const [day, { at, raws }] of READS.entries()) {
      const file = path.join(dir, `day-${day}`, "collect.jsonl");
      await mkdir(path.dirname(file), { recursive: true });
      const sink = fileSink(db, file);
      await sink.save(scope, raws, at, { snapshot: true });
      if (day === 1) await sink.save(feed, FEED, NOW, { snapshot: false });
      endRecord(file, 1, {});
      const files = collectFiles(path.dirname(file));
      expect(files).toEqual([file]);
      expect(readFileSync(file, "utf8")).not.toContain("The end.");
      const stats = await applyCollected(db, files, {
        seeds: SEEDS,
        deadline: Date.now() + 60_000,
        visa: false,
      });
      expect(stats).toMatchObject({ errors: 0, cutShort: 0, boards: day + 1 });
      expect(stats.after).toBe((await storedJobs(db)).length);
    }
    expect(await everything(db)).toEqual(direct);
    // Day two's file says nothing of job 3's post, which hadn't changed, and job 1's had.
    const openings = new Map(direct.jobs.map(({ ext, opening }) => [ext, opening]));
    expect(openings.get("3")).toBe(`0${ABOUT} Python and Spark.`);
    expect(openings.get("1")).toBe(`0${ABOUT} Go and Rust. You have 8+ years of experience.`);

    // Beside the merge: what title-vectors.py follow has done is saved, and the rest listed for it again.
    const trade = path.join(dir, "titles");
    await mkdir(trade);
    const code = Buffer.alloc(256, 1).toString("base64");
    await writeFile(
      path.join(trade, "block-0.json"),
      JSON.stringify({ dims: 256, vectors: [["welder", code, [], []]] }),
    );
    expect(await tradeTitles(db, trade)).toBe(1);
    expect(await readdir(trade)).toEqual(["waiting.json"]);
    const { keys } = JSON.parse(readFileSync(path.join(trade, "waiting.json"), "utf8"));
    expect(keys).toContain("senior backend engineer");
    expect(keys).not.toContain("welder");
  });

  it("come from as many collectors as the workflow starts", () => {
    const workflow = readFileSync(".github/workflows/daily.yml", "utf8");
    const started = [...workflow.matchAll(/- collector: (\d+)/g)].map(([, id]) => Number(id));
    expect(started).toEqual([...COLLECTORS].sort());
  });

  it("refuse a merge that leaves another number of jobs than its own sums say", async () => {
    const db = await getDb();
    await syncBoards(db, SEEDS);
    const file = path.join(dir, "lost", "collect.jsonl");
    await mkdir(path.dirname(file), { recursive: true });
    await fileSink(db, file).save(
      { source: "greenhouse", board: "acme" },
      READS[0]!.raws,
      READS[0]!.at,
      { snapshot: true },
    );
    endRecord(file, 1, {});
    let lost: PromiseLike<unknown> | null = null;
    const merge = applyCollected(db, [file], {
      seeds: SEEDS,
      deadline: Date.now() + 60_000,
      visa: false,
      // Behind the merge's back, once the file is saved.
      progress: (line) => {
        if (line.startsWith("collect.jsonl")) lost = db.delete(jobPacks).then();
      },
    });
    await expect(merge).rejects.toThrow(RowsLostError);
    await expect(merge).rejects.toThrow("but 0 are stored");
    await lost;
  });
});

describe("a Workday site's full read", () => {
  it("falls on its weekday, or on the next read after a missed one", () => {
    const token = "acme.wd5/Careers";
    const week = Array.from({ length: 7 }, (_, day) => NOW + day * DAY);
    const own = week.find((at) => fullReadDay(token, at))!;
    expect(week.filter((at) => fullReadDay(token, at))).toEqual([own]);
    expect(fullReadDay(token, own + DAY, own - DAY)).toBe(true);
    expect(fullReadDay(token, own + 2 * DAY, own)).toBe(false);
  });
});
