import { readFileSync } from "node:fs";
import type { PGlite } from "@electric-sql/pglite";
import { eq, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { beforeEach, describe, expect, it } from "vitest";
import { getDb, type Db } from "@/db/client";
import * as schema from "@/db/schema";
import { applications, jobBoards, jobPosts, savedJobs, titles } from "@/db/schema";
import { createUser, resetDb } from "@/features/auth/lib/test-helpers";
import { kindOf } from "@/features/board/lib/kind-of";
import { WORK_KINDS } from "@/features/board/lib/kinds";
import { FLAG, listingIdOf, publicJobId } from "./codes";
import { setKindModel } from "./settle";
import { kindModelFrom } from "../job-titles/kind-model";
import { rebuildMatchIndex } from "../match/match-index";
import type { RawJob } from "../read/parsers";
import {
  jobCounts,
  keptJob,
  listingRows,
  listSavedJobs,
  saveJob,
  skillWeights,
} from "../read/records";
import { JOB_LIMITS } from "../read/normalize";
import { boardOfId } from "./packs";
import { unpackPost } from "./post-bytes";
import {
  boardFailed,
  boardOf,
  jobRoom,
  refreshSkillWeights,
  roomFor,
  saveJobs,
  STORE_LIMITS,
  storedHashes,
  syncBoards,
  tidyJobs,
} from "./store";
import { changeJobs, storedJobs } from "../test-fixtures";

const DAY = 24 * 60 * 60 * 1_000;
const NOW = Date.UTC(2026, 10, 8, 6);

function raw(id: string, overrides: Partial<RawJob> = {}): RawJob {
  return {
    externalId: id,
    company: "Acme",
    title: `Backend Engineer ${id}`,
    location: "Remote - Germany",
    remote: true,
    employmentType: "full_time",
    postedAt: NOW - DAY,
    validThrough: null,
    url: `https://job-boards.greenhouse.io/acme/jobs/${id}`,
    text: "Build services in Go and PostgreSQL on Kubernetes. You have 3+ years of experience.",
    ...overrides,
  };
}

const ACME = { source: "greenhouse" as const, board: "acme" };
const SEEDS = [{ ats: "greenhouse" as const, token: "acme", company: "Acme" }];

// Every stored job by its source's id (packs.ts decodes them).
async function stored() {
  return (await storedJobs(await getDb())).sort((a, b) =>
    a.ext < b.ext ? -1 : a.ext > b.ext ? 1 : 0,
  );
}

async function rows() {
  return (await stored()).map((job) => ({
    ext: job.ext,
    board: boardOfId(job.id),
    missed: job.missed,
  }));
}

async function jobOf(ext: string) {
  const db = await getDb();
  const row = (await stored()).find((job) => job.ext === ext);
  const [job] = row ? await listingRows(db, [row.id]) : [];
  return job;
}

describe("job store", () => {
  beforeEach(async () => {
    await resetDb();
    await syncBoards(await getDb(), SEEDS);
  });

  it("draws no number for a board it already has, and wraps round once the numbers run out", async () => {
    const db = await getDb();
    const idOf = async (token: string) =>
      (await db.select({ id: jobBoards.id }).from(jobBoards).where(eq(jobBoards.token, token)))[0]
        ?.id;
    const acme = await idOf("acme");
    const more = [
      ...SEEDS,
      { ats: "lever" as const, token: "beta", company: "Beta" },
      { ats: "ashby" as const, token: "gamma", company: "Gamma" },
    ];
    await syncBoards(db, more);
    const [beta, gamma] = [await idOf("beta"), await idOf("gamma")];
    // Syncing again and again gives out nothing: the next new board follows straight on.
    for (let run = 0; run < 3; run += 1) await syncBoards(db, more);
    expect(await idOf("acme")).toBe(acme);
    await syncBoards(db, [...more, { ats: "lever" as const, token: "delta", company: "Delta" }]);
    const delta = await idOf("delta");
    const boards = await db.select({ id: jobBoards.id }).from(jobBoards);
    expect(new Set(boards.map((board) => board.id)).size).toBe(boards.length);
    // A dropped board's number isn't handed to the next new board.
    await syncBoards(db, [...SEEDS, { ats: "ashby" as const, token: "gamma", company: "Gamma" }]);
    expect(await idOf("beta")).toBeUndefined();
    expect((await boardOf(db, "workable", "epsilon")).id).not.toBe(beta);
    expect(gamma).not.toBe(delta);

    // Past the old smallint end the numbers go on (boards 32,768 on get negative listing ids, features/jobs/lib/store/codes.ts)...
    await db.execute(sql`select setval('public.job_boards_id_seq', 32767)`);
    await syncBoards(db, [
      ...SEEDS,
      { ats: "ashby" as const, token: "gamma", company: "Gamma" },
      { ats: "lever" as const, token: "eta", company: "Eta" },
    ]);
    expect(await idOf("eta")).toBe(32768);
    // ...and at the sequence's end (65,534) they start again from the lowest free one.
    await db.execute(sql`select setval('public.job_boards_id_seq', 65534)`);
    await syncBoards(db, [
      ...SEEDS,
      { ats: "ashby" as const, token: "gamma", company: "Gamma" },
      { ats: "lever" as const, token: "zeta", company: "Zeta" },
    ]);
    const zeta = await idOf("zeta");
    expect(zeta).toBeGreaterThan(0);
    expect(zeta).toBeLessThan(32767);
    expect(await idOf("acme")).toBe(acme);
    expect(await idOf("eta")).toBeUndefined();
  });

  it("adds new jobs once and only marks unchanged ones as seen", async () => {
    const db = await getDb();
    const first = await saveJobs(db, ACME, [raw("1"), raw("2"), raw("1")], NOW, { snapshot: true });
    expect(first).toMatchObject({ added: 2, updated: 0, seen: 0 });
    const again = await saveJobs(
      db,
      ACME,
      [raw("1"), raw("2", { title: "Senior Backend Engineer 2" })],
      NOW + DAY,
      { snapshot: true },
    );
    expect(again).toMatchObject({ added: 0, updated: 1, seen: 2 });
    expect(await jobOf("2")).toMatchObject({
      seniority: "senior",
      title: "Senior Backend Engineer 2",
      firstSeenAt: NOW,
      url: "https://job-boards.greenhouse.io/acme/jobs/2",
      keywords: ["Go", "PostgreSQL", "Kubernetes"],
      minYears: 3,
      closed: false,
    });
    const [board] = await db.select().from(jobBoards).where(eq(jobBoards.token, "acme"));
    expect(board).toMatchObject({
      lastStatus: "ok",
      openJobs: 2,
      lastFetchedAt: NOW + DAY,
      urlTemplate: "https://job-boards.greenhouse.io/acme/jobs/{id}",
    });
  });

  it("keeps a link only when the board's pattern doesn't make it, and each title as written", async () => {
    const db = await getDb();
    await saveJobs(
      db,
      ACME,
      [
        raw("1"),
        raw("2"),
        raw("3", { url: "https://acme.example/careers/3" }),
        raw("4", { title: "backend engineer 1", location: "Berlin, Germany" }),
      ],
      NOW,
      { snapshot: true },
    );
    expect((await stored()).map(({ ext, url, title }) => ({ ext, url, title }))).toEqual([
      { ext: "1", url: "", title: "Backend Engineer 1" },
      { ext: "2", url: "", title: "Backend Engineer 2" },
      { ext: "3", url: "https://acme.example/careers/3", title: "Backend Engineer 3" },
      { ext: "4", url: "", title: "backend engineer 1" },
    ]);
    expect((await jobOf("3"))?.url).toBe("https://acme.example/careers/3");
    expect((await jobOf("4"))?.title).toBe("backend engineer 1");
    // titles keeps each title's key once: jobs 1 and 4 share one.
    expect(await db.select({ text: titles.text }).from(titles).orderBy(titles.text)).toEqual([
      { text: "backend engineer 1" },
      { text: "backend engineer 2" },
      { text: "backend engineer 3" },
    ]);
  });

  it("rewrites changed jobs to exactly what a fresh read stores, the board's parts in one statement", async () => {
    const base = await getDb();
    const statements: string[] = [];
    const db: Db = drizzle((base as unknown as { $client: PGlite }).$client, {
      schema,
      logger: { logQuery: (query) => statements.push(query) },
    });
    const posts = Array.from({ length: 5 }, (_, i) =>
      raw(String(i), {
        text: `Ship C++, C# and Node.js services. Job ${i} pays "well"; it's remote.`,
      }),
    );
    // Every field a read writes; seen and missed are kept from the first read.
    const content = async () => (await stored()).map((job) => ({ ...job, seen: 0, missed: 0 }));
    await saveJobs(db, ACME, posts, NOW, { snapshot: true });
    const fresh = await content();
    await changeJobs(
      db,
      () => true,
      (job) => Object.assign(job, { skills: [], grp: 0, flags: 0, hash: 1, facts: "" }),
    );

    statements.length = 0;
    expect(await saveJobs(db, ACME, posts, NOW + DAY, { snapshot: true })).toMatchObject({
      added: 0,
      updated: 5,
      seen: 5,
    });
    expect(
      statements.filter((query) => /^insert into "job_packs"/i.test(query.trim())),
    ).toHaveLength(1);
    expect(await content()).toEqual(fresh);
  });

  it("keeps fewer jobs from a non-startup company board than from a startup's", async () => {
    const db = await getDb();
    const limits = { perBoard: STORE_LIMITS.perBoard, perOtherBoard: STORE_LIMITS.perOtherBoard };
    Object.assign(STORE_LIMITS, { perBoard: 4, perOtherBoard: 2 });
    try {
      const posts = ["1", "2", "3", "4", "5"].map((id, i) => raw(id, { postedAt: NOW - i * DAY }));
      expect(await saveJobs(db, ACME, posts, NOW, { snapshot: true })).toMatchObject({ added: 2 });
      await db.update(jobBoards).set({ startup: true }).where(eq(jobBoards.token, ACME.board));
      expect(await saveJobs(db, ACME, posts, NOW, { snapshot: true })).toMatchObject({ added: 2 });
      expect(await stored()).toHaveLength(4);
    } finally {
      Object.assign(STORE_LIMITS, limits);
    }
  });

  it("drops the jobs a new cap leaves out at once, without marking them missed", async () => {
    const db = await getDb();
    const limits = { perBoard: STORE_LIMITS.perBoard, perOtherBoard: STORE_LIMITS.perOtherBoard };
    const posts = ["1", "2", "3", "4", "5"].map((id, i) => raw(id, { postedAt: NOW - i * DAY }));
    try {
      // The board held five jobs before the cap came down to two.
      Object.assign(STORE_LIMITS, { perOtherBoard: 5 });
      await saveJobs(db, ACME, posts, NOW, { snapshot: true });
      expect(await stored()).toHaveLength(5);
      Object.assign(STORE_LIMITS, { perOtherBoard: 2 });
      expect(await saveJobs(db, ACME, posts, NOW, { snapshot: true })).toMatchObject({
        closed: 3,
        seen: 2,
      });
      // The newest two stay, and neither they nor anything else waits as "missed".
      expect(await rows()).toEqual([
        expect.objectContaining({ ext: "1", missed: 0 }),
        expect.objectContaining({ ext: "2", missed: 0 }),
      ]);
      // A job the board stops listing still gets its run of grace.
      await saveJobs(db, ACME, posts.slice(1), NOW, { snapshot: true });
      expect((await rows()).find((row) => row.ext === "1")?.missed).toBe(1);
    } finally {
      Object.assign(STORE_LIMITS, limits);
    }
  });

  it("keeps the rebuild's marks when a read rewrites a job", async () => {
    const db = await getDb();
    await saveJobs(db, ACME, [raw("1")], NOW, { snapshot: true });
    await rebuildMatchIndex(db, NOW);
    await saveJobs(db, ACME, [raw("1", { title: "Senior Backend Engineer 1" })], NOW, {
      snapshot: true,
    });
    const [row] = await stored();
    expect(row!.flags & FLAG.lead).toBe(FLAG.lead);
  });

  it("keeps the kind a register states where the title names none, and a code's over the title's", async () => {
    const db = await getDb();
    const office = raw("1", { title: "Ведущий специалист", work: { kind: "office" } });
    const read = raw("2", { title: "Backend Engineer 2", work: { kind: "office" } });
    const coded = raw("3", { work: { kind: "sales", coded: true } });
    await saveJobs(db, { source: "mpsv", board: "" }, [office, read, coded], NOW, {
      snapshot: true,
    });
    await rebuildMatchIndex(db, NOW, { full: true });
    const kinds = (await stored()).map((job) => WORK_KINDS[kindOf(job.occ, job.family) - 1]);
    expect(kinds).toEqual(["office", "engineering", "sales"]);
  });

  it("reads a title nothing else tells by the title model and the employer's other jobs", async () => {
    const db = await getDb();
    const kinds = async () =>
      (await stored()).map((job) => WORK_KINDS[kindOf(job.occ, job.family) - 1] ?? "none");
    const shop = Array.from({ length: 20 }, (_, i) =>
      raw(`1${i}`, { title: `Cashier, shop ${i}` }),
    );
    const jobs = [...shop, raw("2", { title: "Assistant Manager" })];
    await saveJobs(db, ACME, jobs, NOW, { snapshot: true });
    expect((await kinds()).at(-1)).toBe("none");
    setKindModel(kindModelFrom(readFileSync("src/data/job-titles/kind-model.br")));
    await rebuildMatchIndex(db, NOW, { full: true });
    setKindModel(null);
    expect(new Set(await kinds())).toEqual(new Set(["retail"]));
  });

  it("leaves a board's row alone while its company name stays the same", async () => {
    const db = await getDb();
    const version = async () =>
      (
        await db
          .select({ xmin: sql<string>`xmin::text` })
          .from(jobBoards)
          .where(eq(jobBoards.token, "acme"))
      )[0]?.xmin;
    const first = await version();
    await syncBoards(db, SEEDS);
    expect(await version()).toBe(first);
    await syncBoards(db, [{ ...SEEDS[0]!, company: "Acme Labs" }]);
    expect(await version()).not.toBe(first);
    const second = await version();
    expect(
      (await syncBoards(db, [{ ...SEEDS[0]!, company: "Acme Labs", startup: true, yc: "S21" }]))
        .changed,
    ).toBe(1);
    expect(await version()).not.toBe(second);
    const [board] = await db
      .select({ startup: jobBoards.startup, yc: jobBoards.yc })
      .from(jobBoards)
      .where(eq(jobBoards.token, "acme"));
    expect(board).toEqual({ startup: true, yc: "S21" });
  });

  it("deletes a job missing from two reads in a row, and gives it the same id if it comes back", async () => {
    const db = await getDb();
    await saveJobs(db, ACME, [raw("1"), raw("2")], NOW, { snapshot: true });
    const id = (await jobOf("2"))!.id;
    await saveJobs(db, ACME, [raw("1")], NOW + DAY, { snapshot: true });
    expect((await rows()).find((row) => row.ext === "2")).toMatchObject({ missed: 1 });
    const third = await saveJobs(db, ACME, [raw("1")], NOW + 2 * DAY, { snapshot: true });
    expect(third.closed).toBe(1);
    expect((await rows()).map((row) => row.ext)).toEqual(["1"]);
    const back = await saveJobs(db, ACME, [raw("1"), raw("2")], NOW + 3 * DAY, { snapshot: true });
    expect(back).toMatchObject({ added: 1, closed: 0 });
    expect((await jobOf("2"))!.id).toBe(id);
    expect((await rows()).find((row) => row.ext === "1")).toMatchObject({ missed: 0 });
  });

  it("keeps one copy of an opening listed by a board and a feed, the board's", async () => {
    const db = await getDb();
    const feedCopy = raw("https://himalayas.app/companies/acme/jobs/backend", {
      title: "Backend Engineer 1",
      location: "Remote · Germany",
    });
    expect(
      await saveJobs(db, { source: "himalayas", board: "" }, [feedCopy], NOW, { snapshot: false }),
    ).toMatchObject({ added: 1 });
    expect(await saveJobs(db, ACME, [raw("1")], NOW, { snapshot: true })).toMatchObject({
      added: 1,
      closed: 1,
    });
    const repeat = raw("https://himalayas.app/companies/acme/jobs/backend-2", {
      title: "Backend Engineer 1",
      location: "Germany, remote",
    });
    expect(
      await saveJobs(db, { source: "himalayas", board: "" }, [repeat], NOW, { snapshot: false }),
    ).toMatchObject({ added: 0, duplicates: 1 });
    const left = await listingRows(
      db,
      (await stored()).map((row) => row.id),
    );
    expect(left.map((row) => row.source)).toEqual(["greenhouse"]);
  });

  it("saves no job with a date ten years back, and deletes one that gets there", async () => {
    const db = await getDb();
    const list = [
      raw("old", { postedAt: NOW - 4_000 * DAY }),
      raw("aging", { postedAt: NOW - 3_645 * DAY }),
      raw("new"),
    ];
    expect(await saveJobs(db, ACME, list, NOW, { snapshot: true })).toMatchObject({ added: 2 });
    expect((await rows()).map((row) => row.ext)).toEqual(["aging", "new"]);
    expect(await tidyJobs(db, NOW + 5 * DAY)).toMatchObject({ aged: 0 });
    expect(await tidyJobs(db, NOW + 7 * DAY)).toMatchObject({ aged: 1 });
    expect((await rows()).map((row) => row.ext)).toEqual(["new"]);
    // The board still lists both, and neither comes back.
    const again = await saveJobs(db, ACME, list, NOW + 8 * DAY, { snapshot: true });
    expect(again).toMatchObject({ added: 0, closed: 0 });
    expect((await rows()).map((row) => row.ext)).toEqual(["new"]);
  });

  it("keeps an old undated job, so it can't come back as new, and drops its post", async () => {
    const db = await getDb();
    const posts = async () => (await db.select({ id: jobPosts.id }).from(jobPosts)).length;
    const list = [raw("undated", { postedAt: null })];
    const feed = { source: "remoteok" as const, board: "" };
    await saveJobs(db, feed, list, NOW, { snapshot: false });
    expect(await posts()).toBe(1);
    // A feed's jobs go after 30 days by their own rule; a board's stay.
    await saveJobs(db, ACME, [raw("board", { postedAt: null, title: "Data Analyst" })], NOW, {
      snapshot: true,
    });
    await tidyJobs(db, NOW + 100 * DAY);
    expect((await rows()).map((row) => row.ext)).toEqual(["board"]);
    expect(await posts()).toBe(0);
  });

  it("keeps an old Workday job without its post, since its list never says how old it is", async () => {
    const db = await getDb();
    const site = { source: "workday" as const, board: "acme.wd1.myworkdayjobs.com/acme/Careers" };
    await syncBoards(db, [...SEEDS, { ats: "workday", token: site.board, company: "Acme" }]);
    const list = [raw("acme/Careers/job/1", { postedAt: NOW - 200 * DAY })];
    expect(await saveJobs(db, site, list, NOW, { snapshot: true })).toMatchObject({ added: 1 });
    expect(await tidyJobs(db, NOW)).toMatchObject({ aged: 0 });
    expect(await rows()).toHaveLength(1);
    expect(await db.select().from(jobPosts)).toEqual([]);
  });

  it("keeps no text for a job its source can be read again from, and a feed's text", async () => {
    const db = await getDb();
    const text = "Run the warehouse floor and train new pickers every week.\n".repeat(150);
    await saveJobs(db, ACME, [raw("board", { text })], NOW, { snapshot: true });
    await saveJobs(db, { source: "remoteok", board: "" }, [raw("feed", { text })], NOW, {
      snapshot: false,
    });
    const [board, feed] = await stored();
    expect(board).toMatchObject({ ext: "board" });
    expect(feed).toMatchObject({ ext: "feed" });
    const posts = await db.select().from(jobPosts);
    // Only the feed's job keeps a post.
    expect(posts.map((row) => row.id)).toEqual([feed!.id]);
    // Brotli bytes, not text: this repetitive post packs to a sliver of its length.
    expect(posts[0]!.text).toBe("");
    expect(posts[0]!.br.length).toBeLessThan(500);
    const post = unpackPost(posts[0]!.br, posts[0]!.text);
    expect(post.length).toBeGreaterThan(5_000);
    expect(post.length).toBeLessThanOrEqual(JOB_LIMITS.feedDescriptionChars);
    expect(post).toContain("Run the warehouse floor and train new pickers every week.");
    const [read] = await listingRows(db, [feed!.id]);
    expect(read!.post).toBe(post);

    // A post stored as text before 2026-12-16 is read from its text.
    await db
      .update(jobPosts)
      .set({ text: "Old text", br: sql`''::bytea` })
      .where(eq(jobPosts.id, feed!.id));
    const [old] = await listingRows(db, [read!.listing]);
    expect(old!.post).toBe("Old text");
  });

  it("keeps work-rights facts and places from the post instead of its text", async () => {
    const db = await getDb();
    await saveJobs(
      db,
      ACME,
      [
        raw("1", {
          location: "Remote",
          text: "This role is open to candidates based in the United Kingdom only. We do not sponsor visas.",
        }),
      ],
      NOW,
      { snapshot: true },
    );
    const [job] = await stored();
    const row = { facts: job!.facts, places: job!.places };
    expect(row).toEqual({ facts: "PGB;!m;R0GB;Un::", places: "GB" });
  });

  it("keeps a Workday job's path under its site, and finds its stored hash by the list's id", async () => {
    const db = await getDb();
    const site = { source: "workday" as const, board: "acme.wd1/Careers" };
    const job = raw("acme/Careers/job/London/Engineer_R1", {
      url: "https://acme.wd1.myworkdayjobs.com/Careers/job/London/Engineer_R1",
      hashKey: "listing",
    });
    await saveJobs(db, site, [job], NOW, { snapshot: true });
    expect((await rows())[0]?.ext).toBe("/job/London/Engineer_R1");
    expect((await jobOf("/job/London/Engineer_R1"))?.url).toBe(job.url);
    const hashes = await storedHashes(db, site, [job.externalId, "acme/Careers/job/x_R2"]);
    expect([...hashes.keys()]).toEqual([job.externalId]);
  });

  it("skips feed jobs past their end date or older than 30 days", async () => {
    const db = await getDb();
    const stats = await saveJobs(
      db,
      { source: "remoteok", board: "" },
      [
        raw("old", { postedAt: NOW - 40 * DAY }),
        raw("ended", { validThrough: NOW - DAY }),
        raw("new"),
      ],
      NOW,
      { snapshot: false },
    );
    expect(stats.added).toBe(1);
  });

  it("keeps a Himalayas job past 30 days, and closes one its slice of the feed no longer has", async () => {
    const db = await getDb();
    const feed = { source: "himalayas" as const, board: "" };
    const aged = (id: string, days: number) =>
      raw(id, { postedAt: NOW - days * DAY, validThrough: NOW + 60 * DAY });
    await saveJobs(db, feed, [aged("a", 41), aged("b", 42), aged("c", 50)], NOW, {
      snapshot: false,
    });
    expect(await tidyJobs(db, NOW)).toMatchObject({ aged: 0 });
    const within = [NOW - 45 * DAY, NOW - 40 * DAY] as const;
    const read = await saveJobs(db, feed, [aged("a", 41)], NOW, { snapshot: false, within });
    expect(read).toMatchObject({ seen: 1, closed: 1 });
    expect((await rows()).map((row) => row.ext).sort()).toEqual(["a", "c"]);
  });

  it("deletes a board's jobs after two 404s in a row", async () => {
    const db = await getDb();
    await saveJobs(db, ACME, [raw("1")], NOW, { snapshot: true });
    expect(await boardFailed(db, "greenhouse", "acme", "not_found", NOW + DAY)).toBe(0);
    expect(await boardFailed(db, "greenhouse", "acme", "not_found", NOW + 2 * DAY)).toBe(1);
    expect(await rows()).toEqual([]);
  });

  it("deletes the jobs of a board taken off the seed list", async () => {
    const db = await getDb();
    await saveJobs(db, ACME, [raw("1")], NOW, { snapshot: true });
    expect((await syncBoards(db, [])).dropped).toBe(1);
    expect(await rows()).toEqual([]);
  });

  it("expires and ages out jobs, and a saved one stays saved as it was", async () => {
    const db = await getDb();
    const user = await createUser("maya@example.com");
    await saveJobs(db, ACME, [raw("1", { validThrough: NOW + DAY }), raw("2")], NOW, {
      snapshot: true,
    });
    await saveJobs(
      db,
      { source: "remoteok", board: "" },
      [raw("3", { postedAt: NOW - 29 * DAY })],
      NOW,
      { snapshot: false },
    );
    const one = await jobOf("1");
    expect((await saveJob(db, user.id, one!.id, 1, NOW)).status).toBe("saved");

    expect(await tidyJobs(db, NOW + 2 * DAY)).toMatchObject({ expired: 1, aged: 1 });
    expect((await rows()).map((row) => row.ext)).toEqual(["2"]);
    const [saved] = await listSavedJobs(db, user.id);
    expect(saved).toMatchObject({
      id: one!.id,
      title: "Backend Engineer 1",
      company: "Acme",
      url: "https://job-boards.greenhouse.io/acme/jobs/1",
      keywords: ["Go", "PostgreSQL", "Kubernetes"],
      closed: true,
      savedAt: NOW,
    });
    expect(await keptJob(db, user.id, one!.id)).toMatchObject({
      title: "Backend Engineer 1",
      closed: true,
      description: "",
    });
  });

  it("keeps an application's job once the job is gone", async () => {
    const db = await getDb();
    const user = await createUser("maya@example.com");
    await saveJobs(db, ACME, [raw("1")], NOW, { snapshot: true });
    const job = await jobOf("1");
    await db.insert(applications).values({
      id: crypto.randomUUID(),
      userId: user.id,
      company: "Acme",
      jobId: job!.id,
      job: { ...job!, keywords: job!.keywords },
      appliedAt: NOW,
      statusChangedAt: NOW,
      createdAt: NOW,
      updatedAt: NOW,
    });
    await boardFailed(db, "greenhouse", "acme", "not_found", NOW);
    await boardFailed(db, "greenhouse", "acme", "not_found", NOW);
    expect(await rows()).toEqual([]);
    expect(await keptJob(db, user.id, job!.id)).toMatchObject({
      title: "Backend Engineer 1",
      closed: true,
    });
    expect(await db.select({ jobId: savedJobs.jobId }).from(savedJobs)).toEqual([]);
  });

  it("trims the oldest rows past the cap", async () => {
    const db = await getDb();
    const many = Array.from({ length: 5 }, (_, i) =>
      raw(String(i), { postedAt: NOW - (10 - i) * DAY }),
    );
    await saveJobs(db, ACME, many, NOW, { snapshot: true });
    const cap = STORE_LIMITS.maxRows;
    Object.assign(STORE_LIMITS, { maxRows: 3 });
    try {
      expect((await tidyJobs(db, NOW)).trimmed).toBe(2);
    } finally {
      Object.assign(STORE_LIMITS, { maxRows: cap });
    }
    expect((await rows()).map((row) => row.ext)).toEqual(["2", "3", "4"]);
  });

  it("trims to the run's cap when the database has no room", async () => {
    const db = await getDb();
    const many = Array.from({ length: 4 }, (_, i) =>
      raw(String(i), { postedAt: NOW - (10 - i) * DAY }),
    );
    await saveJobs(db, ACME, many, NOW, { snapshot: true });
    expect((await tidyJobs(db, NOW, 3)).trimmed).toBe(1);
    expect((await rows()).map((row) => row.ext)).toEqual(["1", "2", "3"]);
  });

  it("gives a run room up to the row cap and what fits under the database limit", () => {
    const MB = 1024 * 1024;
    const limit = STORE_LIMITS.maxDatabaseBytes;
    // 100 MB free at 1,000 bytes a job.
    expect(
      roomFor({ rows: 100_000, databaseBytes: limit - 100 * MB, jobTablesBytes: 100_000_000 }),
    ).toEqual({ left: 104_857, cap: 204_857 });
    // An empty database counts a job at minJobBytes, and never past the row cap.
    const fits = Math.floor(limit / STORE_LIMITS.minJobBytes);
    const cap = Math.min(STORE_LIMITS.maxRows, 10 + fits);
    expect(roomFor({ rows: 10, databaseBytes: 0, jobTablesBytes: 0 })).toEqual({
      left: cap - 10,
      cap,
    });
    // A full database keeps its jobs and adds none.
    expect(
      roomFor({ rows: 500_000, databaseBytes: limit + MB, jobTablesBytes: 300_000_000 }),
    ).toEqual({ left: 0, cap: 500_000 });
    // Past the row cap, the cap trims back to it.
    expect(
      roomFor({ rows: STORE_LIMITS.maxRows + 5, databaseBytes: 0, jobTablesBytes: 0 }).cap,
    ).toBe(STORE_LIMITS.maxRows);
  });

  it("adds only as many new jobs as the room holds, newest first, and gives back what closes", async () => {
    const db = await getDb();
    const room = await jobRoom(db);
    expect(room.left).toBeGreaterThan(0);
    const jobs = Array.from({ length: 4 }, (_, i) =>
      raw(String(i), { postedAt: NOW - (10 - i) * DAY }),
    );
    const small = { left: 2, cap: 2 };
    const stats = await saveJobs(db, ACME, jobs, NOW, { snapshot: true, room: small });
    expect(stats).toMatchObject({ added: 2, skipped: 2 });
    expect(small.left).toBe(0);
    expect((await rows()).map((row) => row.ext)).toEqual(["2", "3"]);
    // Two runs without job 3 close it, and its place goes back to the room.
    await saveJobs(db, ACME, [jobs[2]!], NOW + DAY, { snapshot: true, room: small });
    await saveJobs(db, ACME, [jobs[2]!], NOW + DAY + 60_000, { snapshot: true, room: small });
    expect(small.left).toBe(1);
  });

  it("weighs skills by how rare they are among open jobs", async () => {
    const db = await getDb();
    const old = raw("old", {
      title: "Elixir Engineer",
      text: "Elixir, Phoenix and PostgreSQL.",
      postedAt: NOW - 60 * DAY,
    });
    const fresh = Array.from({ length: 6 }, (_, i) =>
      raw(`new${i}`, {
        title: `Engineer ${i}`,
        text: "JavaScript and PostgreSQL.",
        postedAt: NOW - i * 60_000,
      }),
    );
    await saveJobs(db, ACME, [old, ...fresh], NOW, { snapshot: true });
    expect(await refreshSkillWeights(db, NOW)).toBeGreaterThan(0);
    const weights = await skillWeights(db);
    expect(weights.get("Elixir")).toBeCloseTo(Math.log(7), 5);
    expect(weights.get("PostgreSQL")).toBeCloseTo(0.05, 5);
  });

  it("counts an open job of any age, but no wrong date and no filler post", async () => {
    const db = await getDb();
    await saveJobs(
      db,
      ACME,
      [
        raw("wrong", { postedAt: NOW - 4_000 * DAY }),
        raw("old", { postedAt: NOW - 400 * DAY }),
        raw("undated", { postedAt: null }),
        raw("redated", { postedAt: NOW - DAY }),
        raw("pool", { title: "Account Executive — Future Opportunities" }),
      ],
      NOW,
      { snapshot: true },
    );
    await changeJobs(
      db,
      (job) => job.ext === "redated",
      (job) => {
        job.seen -= 4_000 * 24 * 60;
      },
    );
    expect((await jobCounts(db, NOW)).open).toBe(2);
  });

  it("gives each job a public id in the shape of a UUID", async () => {
    const db = await getDb();
    await saveJobs(db, ACME, [raw("1")], NOW, { snapshot: true });
    const [row] = await stored();
    const id = publicJobId(row!.id);
    expect(id).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-8[0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(listingIdOf(id)).toBe(row!.id);
  });
});
