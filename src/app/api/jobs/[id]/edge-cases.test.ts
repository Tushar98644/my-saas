import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { rateLimits, users } from "@/db/schema";
import type { ApiErrorBody, JobPostResponse } from "@/lib/api/types";
import {
  cookieJar,
  resetDb,
  setPlan,
  signInAs as signInFree,
} from "@/features/auth/lib/test-helpers";
import { jobById, saveJob } from "@/features/jobs/lib/feed/records";
import { saveJobs, syncBoards } from "@/features/jobs/lib/feed/store";
import {
  addJobs,
  dropJobs,
  storedJobIds,
  storedJobs,
} from "@/features/jobs/lib/feed/test-fixtures";
import { fakeNet } from "@/features/jobs/lib/posting/test-network";
import { GET } from "./route";

// Pro reads the whole post (src/features/jobs/lib/feed/paywall.ts); "Free and signed-out" below covers the rest.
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
vi.mock("@/features/jobs/lib/feed/public-cache", () => ({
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
vi.mock("@/features/jobs/lib/feed/records", async (importOriginal) => {
  const records = await importOriginal<typeof import("@/features/jobs/lib/feed/records")>();
  return { ...records, jobById: vi.fn(records.jobById) };
});

const NOW = Date.UTC(2026, 10, 21, 12, 30, 0);
const STORED_TEXT = "Build services in Go and PostgreSQL.";
const GONE = { code: "not_found", message: "That job isn't here any more." };

const POSTED = {
  company: "GitLab",
  title: "Senior Backend Engineer",
  location: "Remote, United States",
  remote: true,
  employmentType: "full_time" as const,
  postedAt: NOW - 24 * 60 * 60 * 1_000,
  validThrough: null,
};

async function onlyJobId(): Promise<string> {
  const [row] = await storedJobIds(await getDb());
  return row!.id;
}

// A board's job, kept by every signed-up account that saved it before it closed.
async function seedOpenJob(): Promise<string> {
  const db = await getDb();
  await syncBoards(db, [{ ats: "greenhouse", token: "gitlab", company: "GitLab" }]);
  await saveJobs(
    db,
    { source: "greenhouse", board: "gitlab" },
    [
      {
        ...POSTED,
        externalId: "8638232002",
        url: "https://job-boards.greenhouse.io/gitlab/jobs/8638232002",
        text: STORED_TEXT,
      },
    ],
    NOW,
    { snapshot: true },
  );
  return onlyJobId();
}

// A closed job is gone from the board's rows, never read from its board again, and opens as an
// account saved it.
async function seedClosedJob(): Promise<string> {
  const db = await getDb();
  const id = await seedOpenJob();
  for (const user of await db.select({ id: users.id }).from(users))
    expect(await saveJob(db, user.id, id, NOW)).toBe("saved");
  await dropJobs(db);
  return id;
}

// A feed's job keeps its text and is never read live.
async function seedFeedJob(): Promise<string> {
  const db = await getDb();
  await saveJobs(
    db,
    { source: "himalayas", board: "" },
    [
      {
        ...POSTED,
        externalId: "gitlab-senior-backend",
        url: "https://himalayas.app/companies/gitlab/jobs/senior-backend-engineer",
        text: STORED_TEXT,
      },
    ],
    NOW,
    { snapshot: false },
  );
  return onlyJobId();
}

function open(id: string): Promise<Response> {
  return GET(new Request(`http://localhost/api/jobs/${id}`), { params: Promise.resolve({ id }) });
}

async function errorOf(res: Response): Promise<ApiErrorBody["error"]> {
  return ((await res.json()) as ApiErrorBody).error;
}

describe("GET /api/jobs/[id]", () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(NOW);
    await resetDb();
    cookieJar.clear();
    fakeNet.reset();
    vi.mocked(jobById).mockReset();
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.spyOn(console, "warn").mockImplementation(() => {});
    vi.spyOn(console, "info").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it("answers 404 for an id that isn't a job id or isn't stored", async () => {
    await signInAs();
    const malformed = await open("not-a-job");
    expect(malformed.status).toBe(404);
    expect(malformed.headers.get("cache-control")).toBe("no-store");
    expect(await errorOf(malformed)).toEqual(GONE);
    expect(jobById).not.toHaveBeenCalled();

    const missing = await open(crypto.randomUUID());
    expect(missing.status).toBe(404);
    expect(await errorOf(missing)).toEqual(GONE);
    expect(fakeNet.requests).toHaveLength(0);
  });

  it("opens a closed job without asking its board", async () => {
    await signInAs();
    const id = await seedClosedJob();
    const res = await open(id);
    expect(res.status).toBe(200);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect(await res.json()).toMatchObject({
      text: "",
      posting: null,
      job: { id, title: "Senior Backend Engineer", company: "GitLab", closed: true },
    });
    expect(fakeNet.requests).toHaveLength(0);
  });

  it("opens a feed's job from its stored text, once, without asking anyone", async () => {
    await signInAs();
    const id = await seedFeedJob();
    const body = (await (await open(id)).json()) as JobPostResponse;
    expect(body).toMatchObject({
      text: STORED_TEXT,
      posting: null,
      job: { id, source: "himalayas", closed: false },
    });
    expect(body.job).not.toHaveProperty("description");
    expect(await (await open(id)).json()).toEqual(body);
    expect(jobById).toHaveBeenCalledTimes(1);
    expect(fakeNet.requests).toHaveLength(0);
  });

  it("answers 500 when the job can't be read, and opens it once the database is back", async () => {
    await signInAs();
    const id = await seedFeedJob();
    vi.mocked(jobById).mockRejectedValueOnce(new Error("connection terminated unexpectedly"));
    const res = await open(id);
    expect(res.status).toBe(500);
    expect(res.headers.get("cache-control")).toBe("no-store");
    const text = await res.text();
    expect(JSON.parse(text)).toEqual({
      ok: false,
      error: { code: "server_error", message: "Couldn't open that job. Please try again." },
    });
    expect(text).not.toContain("connection terminated");
    expect(vi.mocked(console.error).mock.calls.map((call) => call[0])).toEqual([
      "[error] jobs.read_failed",
    ]);

    expect(((await (await open(id)).json()) as JobPostResponse).text).toBe(STORED_TEXT);
  });

  it("remembers at most 1,000 boards that just failed, forgetting the oldest first", async () => {
    await signInAs();
    fakeNet.resolve("boards-api.greenhouse.io", "93.184.216.34");
    await seedOpenJob();
    const db = await getDb();
    const [job] = await storedJobs(db);
    await addJobs(
      db,
      Array.from({ length: 1_001 }, (_, i) => ({
        ...job!,
        id: job!.id + i + 1,
        dedupe: job!.dedupe + i + 1,
        ext: String(9_000_000_001 + i),
        url: "",
      })),
    );
    const live = (await storedJobIds(db))
      .filter((row) => row.externalId.startsWith("9"))
      .sort((a, b) => a.externalId.localeCompare(b.externalId));
    expect(live).toHaveLength(1_001);

    for (const [i, { id }] of live.entries()) {
      // Only the miss list is under test here, not the hourly cap on opens.
      if (i % 100 === 0) await db.delete(rateLimits);
      expect((await open(id)).status).toBe(200);
    }
    expect(fakeNet.requests).toHaveLength(1_001);

    expect(await (await open(live[1]!.id)).json()).toMatchObject({ posting: null });
    expect(fakeNet.requests).toHaveLength(1_001);
    expect(await (await open(live[0]!.id)).json()).toMatchObject({ posting: null });
    expect(fakeNet.requests).toHaveLength(1_002);
    expect(fakeNet.urls().at(-1)).toContain("/jobs/9000000001");
  });
});
