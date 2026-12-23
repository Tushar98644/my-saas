import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { eq } from "drizzle-orm";
import JSZip from "jszip";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as exportData } from "@/app/api/account/export/route";
import { GET as billingHistory } from "@/app/api/billing/history/route";
import { POST as start } from "@/app/api/start/route";
import { FREE_JOB_MATCHES } from "@/config/plans";
import { getDb } from "@/db/client";
import { matchCache, rateLimits, resumes, savedJobs, users } from "@/db/schema";
import { countStatements } from "@/db/testing";
import { cookieJar, resetDb, setPlan, signInAs } from "@/features/auth/lib/test-helpers";
import type { SessionUser } from "@/features/auth/lib/types";
import { exportJobFiles } from "@/features/jobs/lib/files/export";
import { linkShard } from "@/features/jobs/lib/files/layout";
import { resetJobFiles, sourceFromEnv, type FileSource } from "@/features/jobs/lib/files/read";
import { localSink } from "@/features/jobs/lib/files/sink";
import { emptyWorkProfile } from "@/features/eligibility/lib/profile";
import { openingMatchesRequest } from "@/features/jobs/components/match-request";
import { DAILY_JOBS } from "@/features/jobs/lib/match/daily-jobs";
import { rebuildMatchIndex } from "@/features/jobs/lib/match/match-index";
import type { RawJob } from "@/features/jobs/lib/read/parsers";
import { listingRows } from "@/features/jobs/lib/read/records";
import { saveJobs, syncBoards } from "@/features/jobs/lib/store/store";
import { storedJobs } from "@/features/jobs/lib/test-fixtures";
import {
  DEFAULT_FILTERS,
  JOB_PAGE_SIZE,
  NO_CHOICE,
  type JobMatchesRequestBody,
} from "@/features/jobs/lib/types";
import { rankNewMatches } from "@/features/notifications/lib/weekly-jobs";
import { createSampleResume } from "@/features/resume/lib/sample";
import type { StartLater } from "@/lib/api/seeds";
import type { JobMatchesResponse } from "@/lib/api/types";
import { DAY_MS, HOUR_MS } from "@/lib/time";
import { POST as guest } from "./guest/route";
import { POST as matches } from "./matches/route";
import { GET as savedList } from "./saved/route";

// What people get while the jobs come from the job files, as in production: the links a page shows are read for that
// page alone, and Free gets none.

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);

const NOW = Date.now();
const LINK = "https://job-boards.greenhouse.io/acme/jobs/";
const REMOTE_OK = "https://remoteok.com/remote-jobs/";

const raw = (id: string, overrides: Partial<RawJob> = {}): RawJob => ({
  externalId: id,
  company: `Company ${id}`,
  title: "Backend Engineer",
  location: "Berlin, Germany",
  remote: false,
  employmentType: "full_time",
  postedAt: NOW - DAY_MS,
  validThrough: null,
  url: `${LINK}${id}`,
  text: "Build services in TypeScript, Node.js and PostgreSQL on Kubernetes.",
  ...overrides,
});

const PROFILE = {
  skills: ["TypeScript", "Node.js", "PostgreSQL", "React", "Go"],
  titles: ["Software Engineer"],
  years: 4,
};
const post = (route: string, body: unknown) =>
  new Request(`http://localhost/api/${route}`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-forwarded-for": "203.0.113.7" },
    body: JSON.stringify(body),
  });
const ranked = async (body: Partial<JobMatchesRequestBody> = {}) => {
  const res = await matches(post("jobs/matches", { profile: PROFILE, ...body }));
  expect(res.status).toBe(200);
  return (await res.json()) as JobMatchesResponse;
};

describe("jobs from the job files", () => {
  let dir = "";
  // Each job's link as the database has it.
  let linkOf: Map<string, string>;
  let read: { key: string; bytes: number }[] = [];
  const kinds = () => ({
    links: read.filter(({ key }) => key.includes("/links/")).length,
    posts: read.filter(({ key }) => key.includes("/posts/")).length,
  });
  // How many link files hold these jobs.
  const linkFiles = (jobs: readonly { id: string }[]) =>
    new Set(jobs.map(({ id }) => linkShard(Number.parseInt(id.replaceAll("-", "").slice(-12), 16))))
      .size;
  const coldServer = () => {
    const files = sourceFromEnv();
    read = [];
    const noted =
      (from: FileSource["pub"]): FileSource["pub"] =>
      async (key, part) => {
        const bytes = await from(key, part);
        read.push({ key, bytes: bytes?.length ?? 0 });
        return bytes;
      };
    resetJobFiles({ pub: noted(files.pub), priv: noted(files.priv!) });
  };

  beforeAll(async () => {
    await resetDb();
    const db = await getDb();
    await syncBoards(db, [{ ats: "greenhouse", token: "acme", company: "Acme" }]);
    await saveJobs(
      db,
      { source: "greenhouse", board: "acme" },
      [
        ...Array.from({ length: 45 }, (_, i) => raw(String(i + 1))),
        // One opening in two cities: the copy in Paris stands in for its lead.
        raw("lead", { company: "Twins", title: "Platform Engineer", postedAt: NOW - HOUR_MS }),
        raw("copy", { company: "Twins", title: "Platform Engineer", location: "Paris, France" }),
      ],
      NOW,
      { snapshot: true },
    );
    await saveJobs(
      db,
      { source: "remoteok", board: "" },
      [
        raw("rok", {
          company: "Faraway",
          title: "Software Engineer",
          location: "Worldwide",
          remote: true,
          postedAt: NOW - HOUR_MS,
          url: `${REMOTE_OK}rok`,
        }),
      ],
      NOW,
      { snapshot: true },
    );
    await rebuildMatchIndex(db, NOW);
    const ids = (await storedJobs(db)).map((job) => job.id);
    linkOf = new Map((await listingRows(db, ids)).map((job) => [job.id, job.url]));
    expect([...linkOf.values()].every(Boolean)).toBe(true);
    dir = await mkdtemp(path.join(os.tmpdir(), "from-files-"));
    await exportJobFiles(db, localSink(dir), { now: NOW, run: "one" });
    process.env.JOBS_FROM_FILES = "1";
    process.env.JOB_FILES_DIR = dir;
  });
  beforeEach(async () => {
    const db = await getDb();
    await db.delete(users);
    cookieJar.clear();
    coldServer();
  });
  afterAll(async () => {
    delete process.env.JOBS_FROM_FILES;
    delete process.env.JOB_FILES_DIR;
    resetJobFiles();
    await rm(dir, { recursive: true, force: true });
  });

  const signIn = async (plan: "free" | "pro", email = `${plan}@example.com`) => {
    const user = await signInAs(email);
    return plan === "free" ? user : setPlan(user, "pro");
  };
  const linked = (jobs: readonly { id: string; url: string }[]) =>
    expect(jobs.map(({ url }) => url)).toEqual(jobs.map(({ id }) => linkOf.get(id)));

  it("gives Pro each job's own link, on the page asked for and the one kept with it", async () => {
    await signIn("pro");
    const first = await ranked();
    expect(first.jobs).toHaveLength(JOB_PAGE_SIZE);
    linked(first.jobs);
    const kept = await (await getDb()).select().from(matchCache);
    const pages = kept.map(({ value }) => value as unknown as JobMatchesResponse);
    expect(pages.map(({ page }) => page).sort()).toEqual([1, 2]);
    for (const page of pages) linked(page.jobs);
    // Only those two pages' links were read, and no post.
    expect(kinds()).toEqual({ links: linkFiles(pages.flatMap(({ jobs }) => jobs)), posts: 0 });

    // The kept page comes back whole, and the third is ranked again.
    coldServer();
    const second = await ranked({ page: 2 });
    expect(kinds().links).toBe(0);
    linked(second.jobs);
    const third = await ranked({ page: 3 });
    linked(third.jobs);
    const ids = [first, second, third].flatMap(({ jobs }) => jobs.map(({ id }) => id));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(first.total);
  });

  it("gives a copy shown in place of its lead the copy's own link, and a search its own", async () => {
    await signIn("pro");
    const lookingFor = { title: "Platform Engineer", family: null, level: null, remote: false };
    const { jobs } = await ranked({ lookingFor: { ...lookingFor, place: "c:FR" } });
    expect(jobs.find(({ company }) => company === "Twins")).toMatchObject({
      location: "Paris, France",
      url: `${LINK}copy`,
    });
    linked(jobs);
    coldServer();
    const found = await ranked({ filters: { ...DEFAULT_FILTERS, q: "platform twins" } });
    expect(found.jobs.map(({ company }) => company)).toEqual(["Twins"]);
    linked(found.jobs);
    expect(kinds()).toEqual({ links: 1, posts: 0 });
  });

  it("counts the wider search without reading its links", async () => {
    await signIn("pro");
    const lookingFor = { title: "Software Engineer", family: null, level: null, remote: false };
    const some = await ranked({ lookingFor: { ...lookingFor, place: "c:FR" } });
    expect(some.anywhere).toBeGreaterThan(some.matching);
    expect(kinds().links).toBe(linkFiles(some.jobs));
  });

  it("never gives Free or a visitor a link, but Free's to Remote OK, whose terms ask for it", async () => {
    await signIn("free");
    const answers: [Response, string[]][] = [
      [await matches(post("jobs/matches", { profile: PROFILE })), [`${REMOTE_OK}rok`]],
      [await guest(post("jobs/guest", { profile: PROFILE, place: "anywhere" })), []],
    ];
    for (const [res, links] of answers) {
      expect(res.status).toBe(200);
      const text = await res.text();
      expect(text).not.toContain(LINK);
      const { jobs } = JSON.parse(text) as Pick<JobMatchesResponse, "jobs">;
      expect(jobs.length).toBeGreaterThan(1);
      expect(jobs.map(({ company }) => company)).toContain("Faraway");
      expect(jobs.flatMap(({ url }) => url || [])).toEqual(links);
    }
  });

  it("still finds a Free account its week's jobs for the email", async () => {
    const user = await signIn("free");
    const sample = createSampleResume();
    const data = {
      ...sample,
      experience: sample.experience.map((job) => ({ ...job, title: "Software Engineer" })),
      skills: [{ id: "s", label: "Skills", items: PROFILE.skills }],
    };
    const db = await getDb();
    await db
      .insert(resumes)
      .values({ userId: user.id, id: data.id, data, createdAt: NOW, updatedAt: NOW });
    const due = { userId: user.id, plan: "free" as const };
    const found = await rankNewMatches(db, due, NOW - 7 * DAY_MS, NOW, null);
    expect(found!.jobs.length).toBeGreaterThan(0);
    linked(found!.jobs);
    expect(kinds().posts).toBe(0);
  });

  describe("saved", () => {
    const SAVED = "https://saved.example/";
    // One with its copy, one whose copy has no link, one with no copy, and one that has closed.
    const save = async (user: SessionUser) => {
      const [one, two, three] = [...linkOf].filter(([, url]) => url.startsWith(LINK));
      const job = {
        source: "greenhouse" as const,
        company: "Acme",
        title: "Saved",
        location: "",
        remote: false,
        employmentType: null,
        seniority: "mid" as const,
        postedAt: 1,
        keywords: [],
      };
      const closed = crypto.randomUUID();
      const rows = [
        { jobId: one![0], job: { ...job, url: `${SAVED}one` } },
        { jobId: two![0], job: { ...job, url: "" } },
        { jobId: three![0], job: null },
        { jobId: closed, job: { ...job, url: `${SAVED}closed` } },
      ];
      await (
        await getDb()
      )
        .insert(savedJobs)
        .values(rows.map((row, i) => ({ ...row, userId: user.id, savedAt: 10 - i })));
      return { one, two, three, blank: [{ id: two![0] }, { id: three![0] }] };
    };
    const lists = async () => ({
      saved: ((await (await savedList()).json()) as { jobs: { url: string }[] }).jobs,
      start: (
        (await (await start(post("start", { path: "/dashboard/jobs" }))).json()) as {
          seeds: { savedJobs: { jobs: { url: string }[] } };
        }
      ).seeds.savedJobs.jobs,
    });

    it("shows Pro the link kept with each, and reads only those that have none", async () => {
      const { two, three, blank } = await save(await signIn("pro"));
      const links = [`${SAVED}one`, two![1], three![1], `${SAVED}closed`];
      for (const jobs of Object.values(await lists()))
        expect(jobs.map(({ url }) => url)).toEqual(links);
      expect((await ranked({ view: "saved" })).jobs.map(({ url }) => url)).toEqual(links);
      expect(kinds()).toEqual({ links: linkFiles(blank), posts: 0 });
    });

    it("exports an open job's link as it is now", async () => {
      const { one, two, three } = await save(await signIn("pro"));
      const res = await exportData(new Request("http://localhost/api/account/export"));
      const zip = await JSZip.loadAsync(await res.arrayBuffer());
      const jobs = JSON.parse(await zip.file("saved-jobs.json")!.async("string")) as {
        url: string;
      }[];
      expect(jobs.map(({ url }) => url).sort()).toEqual(
        [one![1], two![1], three![1], `${SAVED}closed`].sort(),
      );
    });

    it("never gives Free one", async () => {
      await save(await signIn("free"));
      for (const jobs of Object.values(await lists()))
        expect(jobs.map(({ url }) => url)).toEqual(["", "", "", ""]);
      const res = await exportData(new Request("http://localhost/api/account/export"));
      const zip = await JSZip.loadAsync(await res.arrayBuffer());
      const text = await zip.file("saved-jobs.json")!.async("string");
      expect(text).not.toMatch(/https?:/);
    });
  });

  // POST /api/start brings the opened page's matches and facts on its second line (dashboard/start-later.ts).
  describe("with the app's first answer", () => {
    const BODY = { profile: PROFILE, filters: DEFAULT_FILTERS, page: 1, view: "matches" };
    beforeEach(async () => void (await (await getDb()).delete(rateLimits)));
    const open = async (path: string, later: object | undefined, more: object = {}) => {
      const [text, statements] = await countStatements(async () =>
        (await start(post("start", { path, later, ...more }))).text(),
      );
      const [first, second] = text.split("\n").map((line) => JSON.parse(line) as unknown);
      return { first, second: second as StartLater | undefined, statements };
    };
    const linksCounted = async (userId: string) =>
      (
        await (
          await getDb()
        )
          .select({ count: rateLimits.count })
          .from(rateLimits)
          .where(eq(rateLimits.key, `daily-links:user:${userId}`))
      )[0]?.count ?? 0;

    it("gives Pro what the route gives, in two statements, against the same numbers", async () => {
      const { id } = await signIn("pro", "later1@example.com");
      for (const counted of [1, 2]) {
        const { second, statements } = await open("/dashboard/jobs", { jobs: BODY, facts: true });
        expect(statements).toBe(2);
        const { asked, shown, answer } = second!.matches!;
        expect({ asked, shown }).toEqual({ asked: JSON.stringify(BODY), shown: true });
        expect(answer.jobs).toHaveLength(JOB_PAGE_SIZE);
        linked(answer.jobs);
        expect(second!.facts!.asked.ids).toEqual(answer.jobs.map((job) => job.id));
        expect(Object.keys(second!.facts!.jobs)).toHaveLength(JOB_PAGE_SIZE);
        expect(await linksCounted(id)).toBe(counted * JOB_PAGE_SIZE);
      }
      const own = (await open("/dashboard", { jobs: BODY })).second!.matches!.answer;
      const routes = await ranked(BODY as Partial<JobMatchesRequestBody>);
      expect(own).toEqual({ ...routes, requestId: expect.any(String) });
      expect(await linksCounted(id)).toBe(4 * JOB_PAGE_SIZE);
    });

    it("sends no match past the day's number, and the route then says so", async () => {
      const { id } = await signIn("pro", "later2@example.com");
      const full = async () =>
        void (await (await getDb()).update(rateLimits).set({ count: DAILY_JOBS.links }));
      await open("/dashboard/jobs", { jobs: BODY });
      await full();
      // The page kept from before, and one ranked anew.
      for (const jobs of [BODY, { ...BODY, profile: { ...PROFILE, years: 9 } }])
        expect((await open("/dashboard/jobs", { jobs, facts: true })).second).toEqual({
          matches: null,
          facts: null,
          history: null,
        });
      expect(await linksCounted(id)).toBeGreaterThan(DAILY_JOBS.links);
      expect((await matches(post("jobs/matches", BODY))).status).toBe(429);
    });

    it("gives Free its few and no link, as the route does, and counts it as the route does", async () => {
      const { id } = await signIn("free", "later3@example.com");
      const { second, statements } = await open("/dashboard/jobs", { jobs: BODY, facts: true });
      expect(statements).toBe(2);
      const { answer } = second!.matches!;
      expect(answer.locked).toBe(true);
      expect(answer.jobs).toHaveLength(FREE_JOB_MATCHES);
      const routes = await ranked(BODY as Partial<JobMatchesRequestBody>);
      expect(answer).toEqual({ ...routes, requestId: expect.any(String) });
      expect(JSON.stringify(second)).not.toContain(LINK);
      expect(await linksCounted(id)).toBe(0);
      // 30 a minute from both together.
      for (let asked = 2; asked < 30; asked++)
        expect((await matches(post("jobs/matches", BODY))).status).toBe(200);
      expect((await open("/dashboard/jobs", { jobs: BODY })).second!.matches).toBeNull();
      expect((await matches(post("jobs/matches", BODY))).status).toBe(429);
    });

    it("asks for a new browser what its page is about to ask", async () => {
      const user = await signIn("pro", "later4@example.com");
      const resume = createSampleResume();
      await (await getDb()).insert(resumes).values({
        id: resume.id,
        userId: user.id,
        data: resume,
        createdAt: 1,
        updatedAt: resume.updatedAt,
      });
      const { second, statements } = await open("/dashboard", { jobs: true });
      // The statement that opens the app, its titles' vectors, and the page kept and counted.
      expect(statements).toBeLessThanOrEqual(3);
      const asked = openingMatchesRequest(
        resume,
        { profile: emptyWorkProfile(), lookingFor: NO_CHOICE },
        Date.now(),
        undefined,
        "",
      );
      expect(second!.matches).toMatchObject({ asked: JSON.stringify(asked), shown: false });
      expect(second!.matches!.answer.total).toBe((await ranked(asked!)).total);
      // The same where the browser holds the resume already, so the lists come without its words.
      const held = await open(
        "/dashboard/jobs",
        { jobs: true },
        { synced: [[resume.id, resume.updatedAt]] },
      );
      expect(held.statements).toBeLessThanOrEqual(3);
      expect(held.second!.matches).toMatchObject({ asked: JSON.stringify(asked), shown: true });
    });

    it("brings the Plan tab its payments, against the route's own number", async () => {
      for (const [plan, email] of [
        ["free", "later7@example.com"],
        ["pro", "later8@example.com"],
      ] as const) {
        const { id } = await signIn(plan, email);
        const { second } = await open("/dashboard/account", { jobs: true, facts: true });
        expect(second).toMatchObject({ matches: null, facts: null });
        const route = await billingHistory();
        expect(await route.json()).toEqual(second!.history);
        const key = eq(rateLimits.key, `history:user:${id}`);
        const db = await getDb();
        const [counted] = await db.select().from(rateLimits).where(key);
        expect(counted!.count).toBe(2);
        await db.update(rateLimits).set({ count: 60 }).where(key);
        const refused = await open("/dashboard/account", {});
        expect(refused.first).toMatchObject({ ok: true, me: { user: { id } } });
        expect(refused.second!.history).toBeNull();
      }
      expect((await open("/dashboard/account", {}, { search: "?tab=profile" })).second).toBe(
        undefined,
      );
    });

    it("costs My jobs no statement of its own, and other pages no second line", async () => {
      const user = await signIn("pro", "later5@example.com");
      const [job] = [...linkOf.keys()];
      await (await getDb()).insert(savedJobs).values({
        userId: user.id,
        jobId: job!,
        savedAt: 1,
        job: { title: "Backend Engineer", company: "Company 1", url: `${LINK}1` } as never,
      });
      const { second, statements } = await open("/dashboard/applications", { facts: true });
      expect(statements).toBe(1);
      expect(second!.facts).toMatchObject({ asked: { ids: [job], companies: ["Company 1"] } });
      expect(Object.keys(second!.facts!.jobs)).toEqual([job]);
      for (const path of ["/dashboard/resumes", "/studio"])
        expect((await open(path, { jobs: BODY, facts: true })).second).toBeUndefined();
      expect((await open("/dashboard/jobs", undefined)).second).toBeUndefined();
      expect((await open("/dashboard/jobs", { jobs: false, facts: true })).second).toBeUndefined();
    });

    // Slow files, as a server that has just started reads them: the lists go at once, and then the second line.
    async function openSlowly(email: string) {
      const { id } = await signIn("pro", email);
      const files = sourceFromEnv();
      resetJobFiles({
        ...files,
        pub: async (...asked) => {
          await new Promise((resolve) => setTimeout(resolve, 1_200));
          return files.pub(...asked);
        },
      });
      const began = Date.now();
      const res = await start(
        post("start", { path: "/dashboard/jobs", later: { jobs: BODY, facts: true } }),
      );
      const read = res.body!.getReader();
      const words = new TextDecoder();
      expect(words.decode((await read.read()).value)).toMatch(/^\{"ok":true,"me":.*\n$/);
      expect(Date.now() - began).toBeLessThan(1_000);
      const second = JSON.parse(words.decode((await read.read()).value)) as StartLater;
      return { id, second };
    }

    it("waits for slow job files, so the page never asks a second time", async () => {
      const { id, second } = await openSlowly("later6@example.com");
      expect(second.matches!.answer.jobs.length).toBeGreaterThan(0);
      expect(second.facts).not.toBeNull();
      expect(await linksCounted(id)).toBe(second.matches!.answer.jobs.length);
    });

    it("gives up on files that take too long, and counts nothing then", async () => {
      const real = setTimeout;
      vi.stubGlobal("setTimeout", (run: () => void, ms: number) =>
        real(run, ms === 10_000 ? 500 : ms),
      );
      try {
        const { id, second } = await openSlowly("later7@example.com");
        expect(second).toEqual({ matches: null, facts: null, history: null });
        await new Promise((resolve) => real(resolve, 4_000));
        expect(await linksCounted(id)).toBe(0);
      } finally {
        vi.unstubAllGlobals();
      }
    });
  });
});
