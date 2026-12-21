import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { resetDb } from "@/features/auth/lib/test-helpers";
import { publicJobId } from "./codes";
import {
  HISTORY_KEPT_MS,
  historyFor,
  historyNote,
  historyRows,
  LONG_OPEN_MS,
  type NewPost,
  noteNewPosts,
  pruneHistory,
} from "./history";
import type { RawJob } from "../read/parsers";
import { saveJobs, syncBoards, tidyJobs } from "./store";
import { storedJobs } from "../test-fixtures";

const DAY = 24 * 60 * 60 * 1_000;
const NOW = Date.UTC(2026, 8, 1, 6);
const ACME = { source: "greenhouse" as const, board: "acme" };

function raw(id: string, overrides: Partial<RawJob> = {}): RawJob {
  return {
    externalId: id,
    company: "Acme",
    title: "Backend Engineer",
    location: "Remote - Germany",
    remote: true,
    employmentType: "full_time",
    postedAt: null,
    validThrough: null,
    url: `https://job-boards.greenhouse.io/acme/jobs/${id}`,
    text: "Build services in Go and PostgreSQL on Kubernetes. You have 3+ years of experience.",
    ...overrides,
  };
}

async function run(jobs: RawJob[], at: number) {
  const db = await getDb();
  await saveJobs(db, ACME, jobs, at, { snapshot: true });
}

// A board that stops listing a job closes it after two runs without it.
async function close(at: number) {
  await run([], at);
  await run([], at + 60_000);
}

async function openIds(): Promise<string[]> {
  const db = await getDb();
  const rows = await storedJobs(db);
  return rows.map((row) => publicJobId(row.id));
}

describe("a job's history", () => {
  beforeEach(async () => {
    await resetDb();
    const db = await getDb();
    await syncBoards(db, [{ ats: "greenhouse", token: "acme", company: "Acme" }]);
  });

  it("counts a new post of the same job 7+ days after the last one as a repost", async () => {
    await run([raw("1")], NOW);
    await close(NOW + DAY);
    await run([raw("2")], NOW + 20 * DAY);
    await close(NOW + 21 * DAY);
    await run([raw("3")], NOW + 40 * DAY);
    const db = await getDb();
    const [row] = await historyRows(db);
    expect(row).toMatchObject({ posts: 3, first: Math.floor(NOW / 60_000) });
    const [id] = await openIds();
    expect(await historyFor(db, [id!], NOW + 40 * DAY)).toEqual(
      new Map([[id, { posts: 3, firstAt: Math.floor(NOW / 60_000) * 60_000 }]]),
    );
  });

  it("writes a merge's buffered posts in one go, as the saves one by one would", async () => {
    const db = await getDb();
    const buffer: NewPost[] = [];
    await saveJobs(db, ACME, [raw("1")], NOW, { snapshot: true, history: buffer });
    await close(NOW + DAY);
    await saveJobs(db, ACME, [raw("2")], NOW + 20 * DAY, { snapshot: true, history: buffer });
    expect(await historyRows(db)).toHaveLength(0);
    await db.transaction((tx) => noteNewPosts(tx, buffer));
    const [row] = await historyRows(db);
    expect(row).toMatchObject({ posts: 2, first: Math.floor(NOW / 60_000) });
  });

  it("never counts the same post coming back, or a new id within a week", async () => {
    await run([raw("1")], NOW);
    await close(NOW + DAY);
    await run([raw("1")], NOW + 2 * DAY);
    await close(NOW + 3 * DAY);
    await run([raw("2")], NOW + 5 * DAY);
    const db = await getDb();
    const [row] = await historyRows(db);
    expect(row?.posts).toBe(1);
  });

  it("keeps different jobs apart", async () => {
    await run([raw("1"), raw("2", { title: "Frontend Engineer" })], NOW);
    const db = await getDb();
    expect(await historyRows(db)).toHaveLength(2);
  });

  it("says something only for a repost or a long-open job", () => {
    expect(historyNote(1, NOW, NOW + DAY)).toBeNull();
    expect(historyNote(1, NOW, NOW + LONG_OPEN_MS)).toEqual({ posts: 1, firstAt: NOW });
    expect(historyNote(2, NOW, NOW + DAY)).toEqual({ posts: 2, firstAt: NOW });
  });

  it("keeps at most the row cap, dropping the keys with the oldest new post, and still dates an open job", async () => {
    await run([raw("1")], NOW);
    await run([raw("1"), raw("2", { title: "Frontend Engineer" })], NOW + DAY);
    const db = await getDb();
    expect(await pruneHistory(db, NOW + 2 * DAY, 1)).toBe(1);
    expect((await historyRows(db)).map((row) => row.last)).toEqual([
      Math.floor((NOW + DAY) / 60_000),
    ]);
    // Job 1 lost its key, and still says how long it has been open.
    const ids = await openIds();
    const notes = await historyFor(db, ids, NOW + LONG_OPEN_MS + DAY);
    expect([...notes.values()]).toContainEqual({
      posts: 1,
      firstAt: Math.floor(NOW / 60_000) * 60_000,
    });
    expect(notes.size).toBe(2);
  });

  it("drops keys with no new post for over a year", async () => {
    await run([raw("1")], NOW);
    const db = await getDb();
    expect((await tidyJobs(db, NOW + DAY)).history).toBe(0);
    expect((await tidyJobs(db, NOW + HISTORY_KEPT_MS + DAY)).history).toBe(1);
    expect(await historyRows(db)).toHaveLength(0);
  });
});
