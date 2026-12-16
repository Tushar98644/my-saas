import { beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { jobHistory } from "@/db/schema";
import { resetDb } from "@/lib/auth/test-helpers";
import { publicJobId } from "./codes";
import { HISTORY_KEPT_MS, historyFor, historyNote, LONG_OPEN_MS } from "./history";
import type { RawJob } from "./parsers";
import { saveJobs, syncBoards, tidyJobs } from "./store";
import { listings } from "@/db/schema";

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
  const rows = await db.select({ id: listings.id }).from(listings);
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
    const [row] = await db.select().from(jobHistory);
    expect(row).toMatchObject({ posts: 3, first: Math.floor(NOW / 60_000) });
    const [id] = await openIds();
    expect(await historyFor(db, [id!], NOW + 40 * DAY)).toEqual(
      new Map([[id, { posts: 3, firstAt: Math.floor(NOW / 60_000) * 60_000 }]]),
    );
  });

  it("never counts the same post coming back, or a new id within a week", async () => {
    await run([raw("1")], NOW);
    await close(NOW + DAY);
    await run([raw("1")], NOW + 2 * DAY);
    await close(NOW + 3 * DAY);
    await run([raw("2")], NOW + 5 * DAY);
    const db = await getDb();
    const [row] = await db.select().from(jobHistory);
    expect(row?.posts).toBe(1);
  });

  it("keeps different jobs apart", async () => {
    await run([raw("1"), raw("2", { title: "Frontend Engineer" })], NOW);
    const db = await getDb();
    expect(await db.select().from(jobHistory)).toHaveLength(2);
  });

  it("says something only for a repost or a long-open job", () => {
    expect(historyNote(1, NOW, NOW + DAY)).toBeNull();
    expect(historyNote(1, NOW, NOW + LONG_OPEN_MS)).toEqual({ posts: 1, firstAt: NOW });
    expect(historyNote(2, NOW, NOW + DAY)).toEqual({ posts: 2, firstAt: NOW });
  });

  it("drops keys with no new post for over a year", async () => {
    await run([raw("1")], NOW);
    const db = await getDb();
    expect((await tidyJobs(db, NOW + DAY)).history).toBe(0);
    expect((await tidyJobs(db, NOW + HISTORY_KEPT_MS + DAY)).history).toBe(1);
    expect(await db.select().from(jobHistory)).toHaveLength(0);
  });
});
