import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { eq, like } from "drizzle-orm";
import { getDb } from "@/db/client";
import { rateLimits, users } from "@/db/schema";
import type { JobPostResponse } from "@/lib/api/types";
import {
  cookieJar,
  resetDb,
  setPlan,
  signInAs as signInFree,
} from "@/features/auth/lib/test-helpers";
import { saveJobs, syncBoards } from "@/features/jobs/lib/store/store";
import { storedJobIds } from "@/features/jobs/lib/test-fixtures";
import { GREENHOUSE_JOB } from "@/features/jobs/lib/posting/test-fixtures";
import { fakeNet } from "@/features/jobs/lib/posting/test-network";
import { FREE_DAILY_JOBS } from "@/features/jobs/lib/match/daily-jobs";
import { HOUR_MS, MINUTE_MS } from "@/lib/time";
import { GET } from "./route";

// Pro reads the whole post (src/features/jobs/lib/match/paywall.ts); "Free and signed-out" below covers the rest.
const signInAs = async (email?: string) => setPlan(await signInFree(email), "pro");

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);
vi.mock("node:dns", async (importOriginal) =>
  (await import("@/features/jobs/lib/posting/test-network")).dnsMock(await importOriginal()),
);
vi.mock(
  "@/features/jobs/lib/posting/transport",
  async () => (await import("@/features/jobs/lib/posting/test-network")).transportMock,
);
// unstable_cache needs Next's server: this keeps what it keeps, every answer and never a throw.
vi.mock("@/features/jobs/lib/companies/public-cache", () => ({
  cachedForDay: <Args extends unknown[], Result>(
    _name: string,
    load: (...args: Args) => Promise<Result>,
  ) => {
    const kept = new Map<string, Result>();
    return async (...args: Args) => {
      const key = JSON.stringify(args);
      if (kept.has(key)) return kept.get(key) as Result;
      const value = await load(...args);
      kept.set(key, value);
      return value;
    };
  },
}));

const BOARD_API =
  "https://boards-api.greenhouse.io/v1/boards/gitlab/jobs/8638232002?questions=true";
const NOW = Date.UTC(2026, 10, 21, 12, 30, 0);

async function seedJobs(count: number): Promise<string[]> {
  const db = await getDb();
  await syncBoards(db, [{ ats: "greenhouse", token: "gitlab", company: "GitLab" }]);
  await saveJobs(
    db,
    { source: "greenhouse", board: "gitlab" },
    Array.from({ length: count }, (_, n) => ({
      externalId: String(8638232002 + n),
      company: "GitLab",
      // Jobs alike become one.
      title: `Senior Backend Engineer${n ? ` ${n}` : ""}`,
      location: "Remote, United States",
      remote: true,
      employmentType: "full_time" as const,
      postedAt: Date.now() - 24 * 60 * 60 * 1_000,
      validThrough: null,
      url: `https://job-boards.greenhouse.io/gitlab/jobs/${8638232002 + n}`,
      text: "Build services in Go and PostgreSQL.",
    })),
    Date.now(),
    { snapshot: true },
  );
  return (await storedJobIds(db)).map(({ id }) => id);
}

const seedJob = async () => (await seedJobs(1))[0]!;

const counted = async (key: string) =>
  (await getDb()).select().from(rateLimits).where(like(rateLimits.key, key));

function open(id: string): Promise<Response> {
  return GET(new Request(`http://localhost/api/jobs/${id}`), { params: Promise.resolve({ id }) });
}

async function read(id: string): Promise<JobPostResponse> {
  const res = await open(id);
  expect(res.status).toBe(200);
  return (await res.json()) as JobPostResponse;
}

describe("GET /api/jobs/[id]", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    await resetDb();
    cookieJar.clear();
    fakeNet.reset();
    fakeNet.resolve("boards-api.greenhouse.io", "93.184.216.34");
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("doesn't keep a failed board read for the day, and keeps the next good one", async () => {
    await signInAs();
    const id = await seedJob();
    fakeNet.json(BOARD_API, { status: 500 }, 500);
    const missed = await read(id);
    expect(missed).toMatchObject({ text: "", posting: null });

    fakeNet.json(BOARD_API, GREENHOUSE_JOB);
    vi.setSystemTime(NOW + 15 * MINUTE_MS);
    const live = await read(id);
    expect(live.text).toContain("Salary range: $120,000–$180,000 & equity.");
    expect(live.posting?.source).toBe("greenhouse");

    fakeNet.json(BOARD_API, { status: 500 }, 500);
    expect((await read(id)).text).toBe(live.text);
    expect(fakeNet.requests).toHaveLength(2);
  });

  it("asks a board that failed again only after 15 minutes, answering the stored text meanwhile", async () => {
    await signInAs();
    const id = await seedJob();
    fakeNet.json(BOARD_API, { status: 500 }, 500);
    expect(await read(id)).toMatchObject({ text: "", posting: null });

    fakeNet.json(BOARD_API, GREENHOUSE_JOB);
    for (const at of [NOW, NOW + MINUTE_MS, NOW + 15 * MINUTE_MS - 1]) {
      vi.setSystemTime(at);
      expect(await read(id)).toMatchObject({ text: "", posting: null });
    }
    expect(fakeNet.requests).toHaveLength(1);

    vi.setSystemTime(NOW + 15 * MINUTE_MS);
    expect((await read(id)).posting?.source).toBe("greenhouse");
    expect(fakeNet.requests).toHaveLength(2);
  });

  it("caps job opens at 200 an hour per account", async () => {
    await signInAs();
    const id = await seedJob();
    fakeNet.json(BOARD_API, GREENHOUSE_JOB);
    await read(id);
    const opens = like(rateLimits.key, "jobs-post:%");
    await (await getDb()).update(rateLimits).set({ count: 199 }).where(opens);
    await read(id);

    const res = await open(id);
    expect(res.status).toBe(429);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(res.headers.get("retry-after")).toBe(String((HOUR_MS - (NOW % HOUR_MS)) / 1_000));
    expect(await res.json()).toMatchObject({ ok: false, error: { code: "rate_limited" } });

    await signInAs("grace@example.com");
    expect((await read(id)).posting?.source).toBe("greenhouse");
    expect(fakeNet.requests).toHaveLength(1);
  });

  describe("Free and signed-out", () => {
    it("holds new free accounts together to a day's posts, but not older or paying ones", async () => {
      const [first, second, third] = (await seedJobs(3)) as [string, string, string];
      const free = await signInFree();
      await read(first);
      await read(first);
      expect((await counted("free:new:posts"))[0]?.count).toBe(1);
      const db = await getDb();
      const all = eq(rateLimits.key, "free:new:posts");
      await db.update(rateLimits).set({ count: 10_000 }).where(all);
      // Refused once isn't read: asking again changes nothing.
      expect((await open(second)).status).toBe(429);
      expect((await open(second)).status).toBe(429);
      await read(first);
      await db.update(users).set({ createdAt: NOW - 8 * 24 * HOUR_MS });
      await read(second);
      await db.update(users).set({ createdAt: NOW });
      await setPlan(free, "pro");
      await read(third);
    });

    it("opens 20 different jobs a day on Free, then says what Pro has", async () => {
      const ids = await seedJobs(FREE_DAILY_JOBS.posts + 2);
      const free = await signInFree();
      const statuses = await Promise.all(ids.map(async (id) => (await open(id)).status));
      const opened = ids.filter((_, n) => statuses[n] === 200);
      const refused = ids.filter((_, n) => statuses[n] === 429);
      expect([opened.length, refused.length]).toEqual([FREE_DAILY_JOBS.posts, 2]);
      for (const id of refused) {
        const again = await open(id);
        expect(again.status).toBe(429);
        expect(await again.text()).toContain("today's 20 full descriptions. Pro opens 500 a day");
      }
      for (const id of opened) await read(id);
      vi.setSystemTime(NOW + 24 * HOUR_MS);
      await read(refused[0]!);
      vi.setSystemTime(NOW);
      await setPlan(free, "pro");
      await read(refused[1]!);
    });

    it("counts a job read again the same day once on Free, and writes no row of it for Pro", async () => {
      const [first, second] = (await seedJobs(2)) as [string, string];
      const free = await signInFree();
      for (let n = 0; n < 3; n++) await read(first);
      expect((await counted("daily-posts-free:%"))[0]?.count).toBe(1);
      await read(second);
      expect((await counted("daily-posts-free:%"))[0]?.count).toBe(2);
      expect((await counted("daily-posts:%"))[0]?.count).toBe(4);
      expect(await counted("once:%")).toHaveLength(2);

      await (await getDb()).delete(rateLimits);
      await setPlan(free, "pro");
      await read(first);
      expect(await counted("once:%")).toHaveLength(0);
    });

    it("gives Free the job and its whole text, without the apply link or the read post; Pro gets both", async () => {
      const free = await signInFree();
      const id = await seedJob();
      fakeNet.json(BOARD_API, GREENHOUSE_JOB);
      const locked = await read(id);
      expect(locked.job.url).toBe("");
      expect(locked.posting).toBeNull();
      expect(locked.text).toContain("Salary range: $120,000–$180,000 & equity.");
      expect(JSON.stringify(locked)).not.toContain("job-boards.greenhouse.io");

      await setPlan(free, "pro");
      const full = await read(id);
      expect(full.job.url).toBe("https://job-boards.greenhouse.io/gitlab/jobs/8638232002");
      expect(full.text).toBe(locked.text);
      // With its source, they are the apply link.
      for (const { job } of [locked, full]) {
        expect(job).not.toHaveProperty("board");
        expect(job).not.toHaveProperty("externalId");
      }
    });
  });
});
