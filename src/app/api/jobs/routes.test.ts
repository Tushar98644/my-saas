import { ne } from "drizzle-orm";
import JSZip from "jszip";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { FREE_JOB_MATCHES, SAVED_JOB_LIMITS } from "@/config/plans";
import { getDb } from "@/db/client";
import { matchEvents, rateLimits, savedJobs, users } from "@/db/schema";
import type { ApiErrorBody, JobMatchesResponse, SavedJobResponse } from "@/lib/api/types";
import {
  cookieJar,
  resetDb,
  setPlan,
  signInAs as signInFree,
} from "@/features/auth/lib/test-helpers";
import { saveWorkProfile } from "@/features/eligibility/lib/records";
import { emptyWorkProfile } from "@/features/eligibility/lib/profile";
import type { RawJob } from "@/features/jobs/lib/read/parsers";
import { forgetSkillNames } from "@/features/jobs/lib/read/records";
import { saveJobs, syncBoards } from "@/features/jobs/lib/store/store";
import { storedJobIds } from "@/features/jobs/lib/test-fixtures";
import { DAILY_JOBS } from "@/features/jobs/lib/match/daily-jobs";
import { JOBS_PREFETCH_HEADER } from "@/features/jobs/lib/match/prefetch-header";
import type { JobMatchesRequestBody } from "@/features/jobs/lib/types";
import { freezeClock } from "@/lib/timing-testing";
import { GET as getProfile } from "../profile/route";
import type { LookingForResponse, WorkProfileResponse } from "@/lib/api/types";
import { rebuildMatchIndex } from "@/features/jobs/lib/match/match-index";
import { GET as company } from "./company/route";
import { POST as event } from "./events/route";
import { PUT as putLookingFor } from "./looking-for/route";
import { POST as matches } from "./matches/route";
import { GET as exportData } from "../account/export/route";
import { POST as start } from "../start/route";
import { GET as readJob } from "./[id]/route";
import { GET as links } from "./links/route";
import { GET as savedList } from "./saved/route";
import { DELETE as unsave, PUT as save } from "./saved/[id]/route";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);
// Outside a request after() throws, as Next's does; a test can hold the work it was handed instead.
const scheduled = vi.hoisted(() => ({ tasks: null as (() => Promise<unknown>)[] | null }));
vi.mock("next/server", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/server")>()),
  after: (task: () => Promise<unknown>) => {
    if (!scheduled.tasks) throw new Error("`after` was called outside a request scope.");
    scheduled.tasks.push(task);
  },
}));

// It needs Next's server.
vi.mock("next/cache", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next/cache")>()),
  unstable_cache: (read: unknown) => read,
}));

const signInAs = async (email?: string) => setPlan(await signInFree(email), "pro");

const DAY = 24 * 60 * 60 * 1_000;

function raw(id: string, overrides: Partial<RawJob> = {}): RawJob {
  return {
    externalId: id,
    company: "Acme",
    title: "Backend Engineer",
    location: "Remote - Germany",
    remote: true,
    employmentType: "full_time",
    postedAt: Date.now() - DAY,
    validThrough: null,
    url: `https://job-boards.greenhouse.io/acme/jobs/${id}`,
    text: "Build services in TypeScript, Node.js and PostgreSQL on Kubernetes.",
    ...overrides,
  };
}

async function seedJobs() {
  const db = await getDb();
  await syncBoards(db, [{ ats: "greenhouse", token: "acme", company: "Acme" }]);
  await saveJobs(
    db,
    { source: "greenhouse", board: "acme" },
    [
      raw("1"),
      raw("2", {
        title: "Senior Frontend Engineer",
        text: "React and TypeScript.",
        postedAt: Date.now() - 2 * DAY,
      }),
      raw("3", {
        title: "Platform Engineer",
        location: "Austin, TX",
        remote: false,
        text: "Go and Kubernetes. Applicants must be authorized to work in the US. We do not sponsor visas.",
      }),
      raw("4", { title: "Account Executive", text: "Sell with Salesforce." }),
    ],
    Date.now(),
    { snapshot: true },
  );
  return storedJobIds(db);
}

const PROFILE = {
  skills: ["TypeScript", "Node.js", "PostgreSQL", "React", "Go"],
  titles: ["Software Engineer"],
  years: 4,
};

function call(
  body: unknown,
  headers: Record<string, string> = { "content-type": "application/json" },
) {
  return matches(
    new Request("http://localhost/api/jobs/matches", {
      method: "POST",
      headers,
      body: JSON.stringify(body),
    }),
  );
}

async function ranked(body: Partial<JobMatchesRequestBody> = {}): Promise<JobMatchesResponse> {
  const res = await call({ profile: PROFILE, ...body });
  expect(res.status).toBe(200);
  expect(res.headers.get("cache-control")).toBe("no-store");
  return (await res.json()) as JobMatchesResponse;
}

const context = (id: string) => ({ params: Promise.resolve({ id }) });

function sendEvent(body: unknown) {
  return event(
    new Request("http://localhost/api/jobs/events", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
  );
}

describe("the Jobs tab on Free", () => {
  beforeEach(async () => {
    await resetDb();
    forgetSkillNames();
    cookieJar.clear();
  });

  it("gets the closest few, unfiltered", async () => {
    const user = await signInFree();
    await seedJobs();
    const preview = await ranked({ filters: { remote: true }, view: "saved", page: 2 });
    expect(preview).toMatchObject({
      locked: true,
      total: 3,
      matching: 3,
      strong: 2,
      openJobs: 4,
      profileReady: false,
    });
    expect(preview.jobs.map((job) => job.title)).toEqual([
      "Backend Engineer",
      "Senior Frontend Engineer",
      "Platform Engineer",
    ]);
    // Apply links are Pro's (src/features/jobs/lib/match/paywall.ts): Free gets none, not even in the JSON.
    expect(preview.jobs.map((job) => job.url)).toEqual(["", "", ""]);
    expect(JSON.stringify(preview)).not.toContain("greenhouse.io/acme/jobs");
    expect(preview.requestId).toMatch(/^[0-9a-f-]{36}$/);
    expect(await (await getDb()).select().from(matchEvents)).toHaveLength(3);

    await setPlan(user, "pro");
    const full = await ranked({ filters: { remote: true } });
    expect(full.locked).toBeUndefined();
    expect(full.jobs.map((job) => job.title)).toEqual([
      "Backend Engineer",
      "Senior Frontend Engineer",
    ]);
    expect(full.jobs.every((job) => job.url.startsWith("https://"))).toBe(true);
  });

  it("saves jobs up to its number, keeps what it had past it, and never gets a saved job's link", async () => {
    const user = await signInFree();
    const db = await getDb();
    const [one, two] = await seedJobs();
    const put = (id: string) =>
      save(new Request("http://localhost/api/jobs/saved/x", { method: "PUT" }), context(id));
    const LINK = "https://job-boards.greenhouse.io/acme/jobs/";
    // Saved in a Pro month and closed since: the account keeps a copy of each, link and all.
    const closed = Array.from({ length: SAVED_JOB_LIMITS.free - 1 }, (_, i) => ({
      userId: user.id,
      jobId: crypto.randomUUID(),
      savedAt: i,
      job: {
        source: "greenhouse" as const,
        company: "Acme",
        title: `Closed ${i}`,
        location: "",
        remote: false,
        employmentType: null,
        seniority: "mid" as const,
        postedAt: 1,
        url: `${LINK}closed-${i}`,
        keywords: [],
      },
    }));
    await db.insert(savedJobs).values(closed);
    expect(await (await put(one!.id)).json()).toMatchObject({ savedCount: SAVED_JOB_LIMITS.free });
    const refused = await put(two!.id);
    expect(refused.status).toBe(402);
    expect(((await refused.json()) as ApiErrorBody).error).toEqual({
      code: "upgrade_required",
      message: "You can save up to 10 jobs. Remove some to save more. Get Pro from $6.",
    });
    // Saves on Free hand no link over, so they take none of the day's.
    expect((await db.select().from(rateLimits)).map(({ key }) => key).join()).not.toContain(
      "daily-links:",
    );

    const answers = {
      list: await savedList(),
      closed: await readJob(new Request("http://localhost/api/jobs/x"), context(closed[0]!.jobId)),
      start: await start(
        new Request("http://localhost/api/start", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ at: 0, path: "/dashboard/applications" }),
        }),
      ),
    };
    for (const [name, answer] of Object.entries(answers)) {
      expect(answer.status, name).toBe(200);
      const text = await answer.text();
      expect(text, name).toMatch(/Backend Engineer|Closed 0/);
      expect(text, name).not.toContain(LINK);
    }
    const zip = await JSZip.loadAsync(
      await (await exportData(new Request("http://localhost/api/account/export"))).arrayBuffer(),
    );
    const exported = (await zip.file("saved-jobs.json")?.async("string")) ?? "";
    expect(exported).toContain("Closed 0");
    expect(exported).not.toContain(LINK);

    // Past the number after a paid plan ends, everything stays and can be removed.
    await db.insert(savedJobs).values({ ...closed[0]!, jobId: crypto.randomUUID() });
    expect((await put(one!.id)).status).toBe(200);
    const removed = await unsave(new Request("http://localhost/x"), context(one!.id));
    expect(await removed.json()).toMatchObject({ savedCount: SAVED_JOB_LIMITS.free });
  });

  it("lets Free set what it's looking for, and ranks its few for it", async () => {
    await signInFree();
    await seedJobs();
    const choice = {
      role: { title: "Account Executive", family: "sales" },
      level: null,
      place: "c:US",
      remote: true,
    };
    const res = await putLookingFor(
      new Request("http://localhost/api/jobs/looking-for", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(choice),
      }),
    );
    expect(res.status).toBe(200);
    const stored = { ...choice, role: { ...choice.role, occupation: null } };
    expect(((await res.json()) as LookingForResponse).choice).toEqual(stored);
    const read = (await (await getProfile()).json()) as WorkProfileResponse;
    expect(read.lookingFor).toEqual(stored);
    expect(read.profile.remoteOnly).toBe(true);

    const lookingFor = {
      title: "Account Executive",
      family: "sales" as const,
      level: "mid" as const,
      place: "g:eu" as const,
      remote: true,
    };
    const preview = await ranked({ lookingFor });
    expect(preview.lookingFor).toEqual({ ...lookingFor, occupation: "41-4011.00" });
    expect(preview.occupation?.name).toBe("Sales Representative (technical products)");
    // Only sales jobs, however many skills the engineering ones share.
    expect(preview.jobs.map((job) => [job.title, job.match.label])).toEqual([
      ["Account Executive", "stretch"],
    ]);

    const bad = await putLookingFor(
      new Request("http://localhost/api/jobs/looking-for", {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...choice, place: "c:XX" }),
      }),
    );
    expect(bad.status).toBe(400);
  });

  it("keeps a role typed in words, reads it as a title, and refuses one that is too long", async () => {
    await signInFree();
    await seedJobs();
    const save = (title: string) =>
      putLookingFor(
        new Request("http://localhost/api/jobs/looking-for", {
          method: "PUT",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            role: { title, family: null, occupation: null },
            level: null,
            place: "anywhere",
            remote: false,
          }),
        }),
      );
    const res = await save("  data analyst ");
    expect(res.status).toBe(200);
    const { choice } = (await res.json()) as LookingForResponse;
    expect(choice.role).toEqual({ title: "data analyst", family: null, occupation: null });
    const typed = {
      title: "backend engineer",
      family: null,
      level: null,
      place: "anywhere" as const,
    };
    const read = await ranked({ lookingFor: { ...typed, remote: false } });
    expect(read.lookingFor?.occupation).toMatch(/^15-/);
    expect((await save("a".repeat(81))).status).toBe(400);
  });

  it(`shows Free at most ${FREE_JOB_MATCHES} and counts the rest`, async () => {
    await signInFree();
    const db = await getDb();
    await syncBoards(db, [{ ats: "greenhouse", token: "acme", company: "Acme" }]);
    await saveJobs(
      db,
      { source: "greenhouse", board: "acme" },
      Array.from({ length: 8 }, (_, i) =>
        raw(String(i), { title: `Backend Engineer, Team ${i}`, company: `Company ${i}` }),
      ),
      Date.now(),
      { snapshot: true },
    );
    const preview = await ranked();
    expect(preview).toMatchObject({ locked: true, matching: 8 });
    expect(preview.jobs).toHaveLength(FREE_JOB_MATCHES);
    expect(preview.jobs.map((job) => job.position)).toEqual([1, 2, 3, 4, 5]);
  });

  it("counts a pass as one of the day's cards, and never shows the passed job again", async () => {
    await signInFree();
    const db = await getDb();
    await syncBoards(db, [{ ats: "greenhouse", token: "acme", company: "Acme" }]);
    await saveJobs(
      db,
      { source: "greenhouse", board: "acme" },
      Array.from({ length: 8 }, (_, i) =>
        raw(String(i), { title: `Backend Engineer, Team ${i}`, company: `Company ${i}` }),
      ),
      Date.now(),
      { snapshot: true },
    );
    const first = await ranked();
    expect(first).toMatchObject({ passedToday: 0 });
    const gone = first.jobs[0]!;
    const passed = await sendEvent({
      kind: "not_fit",
      reason: "level",
      jobId: gone.id,
      requestId: first.requestId,
      position: gone.position,
      label: gone.match.label,
      variant: first.variant,
      resumeHash: first.resumeHash,
    });
    expect(passed.status).toBe(200);
    const after = await ranked();
    expect(after).toMatchObject({ locked: true, passedToday: 1 });
    expect(after.jobs).toHaveLength(FREE_JOB_MATCHES - 1);
    expect(after.jobs.map((job) => job.id)).not.toContain(gone.id);
  });
});

describe("POST /api/jobs/matches", () => {
  beforeEach(async () => {
    await resetDb();
    forgetSkillNames();
    cookieJar.clear();
  });

  it("ranks the matching jobs with labels and reasons, and leaves out the rest", async () => {
    await signInAs();
    await seedJobs();
    const body = await ranked();
    expect(body.jobs.map((job) => [job.title, job.match.label])).toEqual([
      ["Backend Engineer", "strong"],
      ["Senior Frontend Engineer", "strong"],
      ["Platform Engineer", "good"],
    ]);
    expect(body.jobs[0]!.match.reason).toBe(
      "Found in your resume: TypeScript, Node.js, PostgreSQL. Not found: Kubernetes.",
    );
    expect(body).toMatchObject({
      total: 3,
      strong: 2,
      newToday: 3,
      openJobs: 4,
      savedCount: 0,
      profileReady: false,
    });
    expect(JSON.stringify(body)).not.toMatch(/score/i);
  });

  it("uses the work profile for rules, and hides blocked jobs when asked", async () => {
    const user = await signInAs();
    await seedJobs();
    await saveWorkProfile(user.id, {
      ...emptyWorkProfile(),
      country: "DE",
      rights: { us: "sponsorship", uk: null, eu: "authorized", ca: null },
    });
    const lookingFor = {
      title: "Software Engineer",
      family: "engineering" as const,
      level: null,
      place: "anywhere" as const,
      remote: false,
    };
    const all = await ranked({ lookingFor });
    const platform = all.jobs.find((job) => job.title === "Platform Engineer")!;
    expect(platform.match).toMatchObject({ label: "stretch", blocked: true });
    expect(all.profileReady).toBe(true);
    const eligible = await ranked({ lookingFor, filters: { eligibleOnly: true } });
    expect(eligible.jobs.map((job) => job.title)).not.toContain("Platform Engineer");
  });

  it("says how many the same search finds anywhere, when a place leaves few", async () => {
    await signInAs();
    await seedJobs();
    const lookingFor = {
      title: "Software Engineer",
      family: "engineering" as const,
      level: null,
      remote: false,
    };
    const all = await ranked({ lookingFor: { ...lookingFor, place: "anywhere" } });
    expect(all.anywhere).toBeUndefined();
    const some = await ranked({ lookingFor: { ...lookingFor, place: "c:US" } });
    expect(some.matching).toBeLessThan(all.matching);
    expect(some.anywhere).toBe(all.matching);
  });

  it("filters and pages", async () => {
    await signInAs();
    await seedJobs();
    expect((await ranked({ filters: { remote: true } })).jobs.map((job) => job.title)).toEqual([
      "Backend Engineer",
      "Senior Frontend Engineer",
    ]);
    expect((await ranked({ filters: { level: "senior" } })).total).toBe(1);
    expect((await ranked({ filters: { q: "frontend" } })).total).toBe(1);
    expect((await ranked({ page: 2 })).jobs).toEqual([]);
  });

  it("saves and unsaves jobs, and lists the saved ones", async () => {
    await signInAs();
    const first = (await seedJobs()).find((row) => row.externalId === "1");
    const put = await save(
      new Request(`http://localhost/api/jobs/saved/${first!.id}`, { method: "PUT" }),
      context(first!.id),
    );
    expect((await put.json()) as SavedJobResponse).toMatchObject({
      ok: true,
      saved: true,
      savedCount: 1,
    });
    const savedView = await ranked({ view: "saved" });
    expect(savedView.jobs.map((job) => [job.id, job.saved])).toEqual([[first!.id, true]]);
    expect((await ranked()).jobs.find((job) => job.id === first!.id)?.saved).toBe(true);

    const del = await unsave(
      new Request(`http://localhost/api/jobs/saved/${first!.id}`, { method: "DELETE" }),
      context(first!.id),
    );
    expect((await del.json()) as SavedJobResponse).toMatchObject({ saved: false, savedCount: 0 });
    expect((await ranked({ view: "saved" })).jobs).toEqual([]);
  });

  it("leaves a passed job out of the matches for good, cached page or not", async () => {
    await signInAs();
    await seedJobs();
    const first = await ranked();
    const gone = first.jobs[0]!;
    await sendEvent({
      kind: "not_fit",
      reason: "role",
      jobId: gone.id,
      requestId: first.requestId,
      position: gone.position,
      label: gone.match.label,
      variant: first.variant,
      resumeHash: first.resumeHash,
    });
    const after = await ranked();
    expect(after.jobs.map((job) => job.id)).toEqual(first.jobs.slice(1).map((job) => job.id));
    expect(after.passedToday).toBeUndefined();
  });

  it("learns from 3 passes for the same reason, and says what it now leaves out", async () => {
    await signInAs();
    const db = await getDb();
    await syncBoards(db, [{ ats: "greenhouse", token: "acme", company: "Acme" }]);
    await saveJobs(
      db,
      { source: "greenhouse", board: "acme" },
      [
        ...Array.from({ length: 5 }, (_, i) =>
          raw(`s${i}`, { title: `Senior Backend Engineer, Team ${i}`, company: `Senior Co ${i}` }),
        ),
        ...Array.from({ length: 2 }, (_, i) =>
          raw(`m${i}`, { title: `Backend Engineer, Team ${i}`, company: `Mid Co ${i}` }),
        ),
      ],
      Date.now(),
      { snapshot: true },
    );
    const first = await ranked();
    expect(first.learned).toBeUndefined();
    const seniors = first.jobs.filter((job) => job.seniority === "senior");
    expect(seniors.length).toBe(5);
    for (const job of seniors.slice(0, 3)) {
      await sendEvent({
        kind: "not_fit",
        reason: "level",
        jobId: job.id,
        requestId: first.requestId,
        position: job.position,
        label: job.match.label,
        variant: first.variant,
        resumeHash: first.resumeHash,
      });
    }
    const after = await ranked();
    expect(after.learned).toEqual({ levels: ["senior"], places: [], roles: [] });
    expect(after.jobs.map((job) => job.seniority)).toEqual([null, null]);
  });

  it("logs what it showed and what was done with it, never the resume", async () => {
    const user = await signInAs();
    await seedJobs();
    const body = await ranked();
    expect(body).toMatchObject({ variant: "level-years-v1", matching: 3 });
    expect(body.requestId).toMatch(/^[0-9a-f-]{36}$/);
    const db = await getDb();
    const shown = await db.select().from(matchEvents).orderBy(matchEvents.position);
    expect(shown.map((row) => [row.kind, row.position, row.label])).toEqual([
      ["impression", 1, "strong"],
      ["impression", 2, "strong"],
      ["impression", 3, "good"],
    ]);
    expect(shown[0]).toMatchObject({
      userId: user.id,
      requestId: body.requestId,
      resumeHash: body.resumeHash,
    });
    expect(JSON.stringify(shown)).not.toMatch(/TypeScript|Software Engineer/);

    const first = body.jobs[0]!;
    const action = {
      jobId: first.id,
      requestId: body.requestId,
      position: first.position,
      label: first.match.label,
      variant: body.variant,
      resumeHash: body.resumeHash,
    };
    expect((await sendEvent({ ...action, kind: "not_fit", reason: "level" })).status).toBe(200);
    expect((await sendEvent({ ...action, kind: "open" })).status).toBe(200);
    expect((await sendEvent({ ...action, kind: "not_fit" })).status).toBe(400);
    expect((await sendEvent({ ...action, kind: "save", reason: "role" })).status).toBe(400);
    expect((await sendEvent({ ...action, kind: "asked_applied", answer: "yes" })).status).toBe(200);
    expect(
      (await sendEvent({ jobId: first.id, kind: "asked_applied", answer: "not_yet" })).status,
    ).toBe(200);
    expect((await sendEvent({ ...action, kind: "asked_applied" })).status).toBe(400);
    expect((await sendEvent({ ...action, kind: "open", answer: "yes" })).status).toBe(400);
    expect((await sendEvent({ ...action, kind: "asked_applied", answer: "maybe" })).status).toBe(
      400,
    );
    const actions = await db.select().from(matchEvents).where(ne(matchEvents.kind, "impression"));
    expect(actions.map((row) => [row.kind, row.reason, row.answer, row.position])).toEqual(
      expect.arrayContaining([
        ["not_fit", "level", null, 1],
        ["open", null, null, 1],
        ["asked_applied", null, "yes", 1],
        ["asked_applied", null, "not_yet", null],
      ]),
    );
    expect(actions).toHaveLength(4);
    cookieJar.clear();
    expect((await sendEvent({ ...action, kind: "open" })).status).toBe(401);
  });

  it("answers first and writes the impressions after, in a request", async () => {
    await signInAs();
    await seedJobs();
    scheduled.tasks = [];
    try {
      const res = await call({ profile: PROFILE });
      expect(res.status).toBe(200);
      const db = await getDb();
      expect(await db.select().from(matchEvents)).toHaveLength(0);
      expect(scheduled.tasks).toHaveLength(1);
      for (const task of scheduled.tasks) await task();
      const body = (await res.json()) as JobMatchesResponse;
      const logged = await db.select().from(matchEvents);
      expect(logged).toHaveLength(3);
      expect(logged.every((row) => row.requestId === body.requestId)).toBe(true);
    } finally {
      scheduled.tasks = null;
    }
  });

  it("logs a hover prefetch only when the Jobs tab shows it", async () => {
    await signInAs();
    await seedJobs();
    const res = await call(
      { profile: PROFILE },
      { "content-type": "application/json", [JOBS_PREFETCH_HEADER]: "1" },
    );
    expect(res.status).toBe(200);
    const body = (await res.json()) as JobMatchesResponse;
    expect(body.requestId).toMatch(/^[0-9a-f-]{36}$/);
    expect(body.resumeHash).toBeTruthy();
    const db = await getDb();
    expect(await db.select().from(matchEvents)).toHaveLength(0);

    const shown = {
      kind: "impressions",
      requestId: body.requestId,
      variant: body.variant,
      resumeHash: body.resumeHash,
      jobs: body.jobs.map((job) => ({
        jobId: job.id,
        position: job.position,
        label: job.match.label,
      })),
    };
    expect((await sendEvent(shown)).status).toBe(200);
    const logged = await db.select().from(matchEvents).orderBy(matchEvents.position);
    expect(logged.map((row) => [row.kind, row.requestId, row.position, row.label])).toEqual([
      ["impression", body.requestId, 1, "strong"],
      ["impression", body.requestId, 2, "strong"],
      ["impression", body.requestId, 3, "good"],
    ]);
    expect((await sendEvent({ ...shown, jobs: [] })).status).toBe(400);
    const tooMany = Array.from({ length: 21 }, () => shown.jobs[0]);
    expect((await sendEvent({ ...shown, jobs: tooMany })).status).toBe(400);
    expect((await sendEvent({ ...shown, requestId: null })).status).toBe(400);
    expect(await db.select().from(matchEvents)).toHaveLength(3);
  });

  it("takes only a few impression batches a minute, while actions still go through", async () => {
    freezeClock();
    await signInAs();
    const batch = {
      kind: "impressions",
      requestId: crypto.randomUUID(),
      variant: "level-years-v1",
      resumeHash: "abcdefgh12345678",
      jobs: [{ jobId: crypto.randomUUID(), position: 1, label: "good" }],
    };
    for (let i = 0; i < 20; i++) expect((await sendEvent(batch)).status).toBe(200);
    const refused = await sendEvent(batch);
    expect(refused.status).toBe(429);
    expect(refused.headers.get("retry-after")).toBeTruthy();
    const db = await getDb();
    expect(await db.select().from(matchEvents)).toHaveLength(20);
    const open = { kind: "open", jobId: batch.jobs[0]!.jobId, requestId: batch.requestId };
    expect((await sendEvent(open)).status).toBe(200);
  });

  it("gives one account only so many links a day, whichever route it asks, and nothing without Pro", async () => {
    const db = await getDb();
    const used = async () =>
      (await db.select().from(rateLimits)).find(({ key }) => key.startsWith("daily-links:"))?.count;
    await signInAs();
    const [one, two] = await seedJobs();
    const ask = () =>
      links(new Request(`http://localhost/api/jobs/links?ids=${one!.id},${two!.id}`));
    expect((await ask()).status).toBe(200);
    expect(await used()).toBe(2);
    await ranked();
    expect(await used()).toBe(22);
    // Somebody's own saved jobs take nothing.
    await ranked({ view: "saved" });
    expect(await used()).toBe(22);
    // Saving one hands its link over.
    const saving = new Request(`http://localhost/api/jobs/saved/${one!.id}`, { method: "PUT" });
    expect((await save(saving, context(one!.id))).status).toBe(200);
    expect(await used()).toBe(23);
    // A company's panel takes one for each job it lists, not one for each it could.
    await rebuildMatchIndex(db, Date.now());
    const panel = await company(new Request("http://localhost/api/jobs/company?name=Acme"));
    const shown = ((await panel.json()) as { jobs: unknown[] }).jobs.length;
    expect(shown).toBeGreaterThan(1);
    expect(await used()).toBe(23 + shown);
    await db.update(rateLimits).set({ count: DAILY_JOBS.links });
    const refused = await ask();
    expect(refused.status).toBe(429);
    expect(Number(refused.headers.get("retry-after"))).toBeGreaterThan(0);
    expect((await call({ profile: PROFILE })).status).toBe(429);
    await db.update(users).set({ plan: "free" });
    expect((await ask()).status).toBe(402);
  });

  it("refuses saves for unknown jobs, signed-out callers and other websites", async () => {
    const missing = crypto.randomUUID();
    const signedOut = await save(
      new Request(`http://localhost/api/jobs/saved/${missing}`, { method: "PUT" }),
      context(missing),
    );
    expect(signedOut.status).toBe(401);
    // Who is asking comes before what is wrong with the body.
    expect((await sendEvent({ kind: "nonsense" })).status).toBe(401);
    await signInAs();
    expect((await sendEvent({ kind: "nonsense" })).status).toBe(400);
    expect(
      (
        await save(
          new Request(`http://localhost/api/jobs/saved/${missing}`, { method: "PUT" }),
          context(missing),
        )
      ).status,
    ).toBe(404);
    expect(
      (
        await save(
          new Request("http://localhost/api/jobs/saved/nope", { method: "PUT" }),
          context("nope"),
        )
      ).status,
    ).toBe(404);
    const crossSite = await save(
      new Request(`http://localhost/api/jobs/saved/${missing}`, {
        method: "PUT",
        headers: { "sec-fetch-site": "cross-site" },
      }),
      context(missing),
    );
    expect(crossSite.status).toBe(403);
  });
});
