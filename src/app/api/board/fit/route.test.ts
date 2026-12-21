import { beforeEach, describe, expect, it, vi } from "vitest";
import { FREE_JOB_MATCHES } from "@/config/plans";
import { getDb } from "@/db/client";
import { matchEvents, resumes } from "@/db/schema";
import { cookieJar, resetDb, setPlan, signInAs } from "@/features/auth/lib/test-helpers";
import { resetBoardData } from "@/features/board/lib/data";
import type { BoardBestResponse, BoardFitResponse } from "@/features/board/lib/fit";
import { rebuildMatchIndex } from "@/features/jobs/lib/feed/match-index";
import type { RawJob } from "@/features/jobs/lib/feed/parsers";
import { refreshSkillWeights, saveJobs, syncBoards } from "@/features/jobs/lib/feed/store";
import type { JobMatchesResponse } from "@/features/jobs/lib/feed/types";
import { matchProfileOf } from "@/features/jobs/lib/feed/profile";
import { lookingForOf } from "@/features/jobs/lib/feed/looking-for";
import { emptyResume } from "@/features/resume/lib/schema";
import { POST as matches } from "../../jobs/matches/route";
import { GET as board } from "../route";
import { GET } from "./route";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);

const DAY = 24 * 60 * 60 * 1_000;
const JOBS = 9;

function raw(i: number): RawJob {
  return {
    externalId: String(i),
    company: `Company ${i}`,
    title: "Backend Engineer",
    location: "Remote - Germany",
    remote: true,
    employmentType: "full_time",
    postedAt: Date.now() - DAY / 2 - i * 60_000,
    validThrough: null,
    url: `https://job-boards.greenhouse.io/acme/jobs/${i}`,
    text: "Build services in TypeScript, Node.js and PostgreSQL on Kubernetes.",
  };
}

const RESUME = {
  ...emptyResume(),
  basics: { ...emptyResume().basics, name: "Ada", headline: "Backend Engineer" },
  summary: "TypeScript, Node.js, PostgreSQL and Kubernetes services.",
};

async function addResume(userId: string) {
  const now = Date.now();
  await (
    await getDb()
  )
    .insert(resumes)
    .values({ userId, id: RESUME.id, data: RESUME, createdAt: now, updatedAt: now });
}

async function get<T>(query: string): Promise<{ status: number; body: T; text: string }> {
  const res = await GET(new Request(`http://localhost/api/board/fit?${query}`));
  expect(res.headers.get("cache-control")).toBe("no-store");
  const text = await res.text();
  return { status: res.status, body: JSON.parse(text) as T, text };
}

async function boardIds(): Promise<string[]> {
  const res = await board(new Request("http://localhost/api/board"));
  return ((await res.json()) as { jobs: { id: string }[] }).jobs.map((job) => job.id);
}

// What the dashboard's deck shows the same person.
async function deck(): Promise<JobMatchesResponse> {
  const profile = matchProfileOf(RESUME, Math.floor(Date.now() / DAY) * DAY);
  const res = await matches(
    new Request("http://localhost/api/jobs/matches", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ profile, lookingFor: lookingForOf(profile, null) }),
    }),
  );
  return (await res.json()) as JobMatchesResponse;
}

describe("GET /api/board/fit", () => {
  let ids: string[] = [];
  beforeEach(async () => {
    await resetDb();
    cookieJar.clear();
    resetBoardData();
    const db = await getDb();
    await syncBoards(db, [{ ats: "greenhouse", token: "acme", company: "Acme" }]);
    await saveJobs(
      db,
      { source: "greenhouse", board: "acme" },
      Array.from({ length: JOBS }, (_, i) => raw(i)),
      Date.now(),
      { snapshot: true },
    );
    await refreshSkillWeights(db, Date.now());
    await rebuildMatchIndex(db, Date.now());
    ids = await boardIds();
    expect(ids).toHaveLength(JOBS);
  });

  it("is for signed-in people only", async () => {
    expect((await get(`ids=${ids[0]}`)).status).toBe(401);
    expect((await get("best=1")).status).toBe(401);
  });

  it("says there is no resume yet, with no scores", async () => {
    await signInAs();
    expect((await get<BoardFitResponse>(`ids=${ids.join(",")}`)).body).toMatchObject({
      hasResume: false,
      fits: [],
    });
    expect((await get<BoardBestResponse>("best=1")).body).toMatchObject({
      hasResume: false,
      jobs: [],
      more: 0,
    });
  });

  it("sends Free only the day's matches, the same ones the dashboard shows, and counts the rest", async () => {
    const user = await signInAs();
    await addResume(user.id);
    const best = (await get<BoardBestResponse>("best=1")).body;
    expect(best).toMatchObject({ hasResume: true, locked: true, pages: 1 });
    expect(best.jobs).toHaveLength(FREE_JOB_MATCHES);
    expect(best.more).toBe(JOBS - FREE_JOB_MATCHES);
    const open = best.jobs.map((job) => job.id);
    expect((await deck()).jobs.map((job) => job.id).sort()).toEqual([...open].sort());
    // Listed by the score each row shows.
    const score = new Map(best.fits.map((fit) => [fit.id, fit.score]));
    const shown = open.map((id) => score.get(id)!);
    expect(shown).toEqual([...shown].sort((a, b) => b - a));
    // A search is Pro's: Free's answer stays the day's matches.
    const searched = (await get<BoardBestResponse>("best=1&level=senior")).body;
    expect(searched.jobs.map((job) => job.id)).toEqual(open);
    expect(searched.search).toBeUndefined();

    // Every job on the page asked for: the locked ones are not in the answer in any form.
    const page = await get<BoardFitResponse>(`ids=${ids.join(",")}`);
    expect(page.body.locked).toBe(true);
    expect(page.body.fits.map((fit) => fit.id).sort()).toEqual([...open].sort());
    for (const id of ids.filter((id) => !open.includes(id))) expect(page.text).not.toContain(id);
    // A later page shows nothing more.
    expect((await get<BoardBestResponse>("best=1&page=2")).body.jobs.map((job) => job.id)).toEqual(
      open,
    );
  });

  it("counts a job passed today as one of Free's five", async () => {
    const user = await signInAs();
    await addResume(user.id);
    const first = (await deck()).jobs[0]!;
    await (await getDb()).insert(matchEvents).values({
      id: crypto.randomUUID(),
      userId: user.id,
      jobId: first.id,
      kind: "not_fit",
      reason: "level",
      label: first.match.label,
      position: 1,
      variant: "test",
      createdAt: Date.now(),
    } as typeof matchEvents.$inferInsert);
    const best = (await get<BoardBestResponse>("best=1")).body;
    expect(best.jobs).toHaveLength(FREE_JOB_MATCHES - 1);
    expect(best.jobs.map((job) => job.id)).not.toContain(first.id);
    expect(best.jobs.map((job) => job.id).sort()).toEqual(
      (await deck()).jobs.map((job) => job.id).sort(),
    );
  });

  it("sends Pro every score and every match", async () => {
    const user = await setPlan(await signInAs(), "pro");
    await addResume(user.id);
    const page = (await get<BoardFitResponse>(`ids=${ids.join(",")}`)).body;
    expect(page.locked).toBe(false);
    expect(page.fits).toHaveLength(JOBS);
    const best = (await get<BoardBestResponse>("best=1")).body;
    expect(best).toMatchObject({ locked: false, more: 0 });
    expect(best.jobs).toHaveLength(JOBS);
    expect(best.fits).toHaveLength(JOBS);
  });

  it("ranks a whole Pro search, past its first page", async () => {
    const user = await setPlan(await signInAs(), "pro");
    await addResume(user.id);
    const db = await getDb();
    // 25 newer jobs of another kind fill the first page by date; the 9 that fit come first by score.
    await saveJobs(
      db,
      { source: "greenhouse", board: "acme" },
      [
        ...Array.from({ length: JOBS }, (_, i) => raw(i)),
        ...Array.from({ length: 25 }, (_, i) => ({
          ...raw(100 + i),
          title: "Registered Nurse",
          text: "Care for patients on the ward.",
          postedAt: Date.now() - 60_000 * (i + 1),
        })),
      ],
      Date.now(),
      { snapshot: true },
    );
    await rebuildMatchIndex(db, Date.now());
    resetBoardData();
    const ask = (page: number) => get<BoardBestResponse>(`best=1&page=${page}&workplace=remote`);
    const first = await ask(1);
    const second = await ask(2);
    expect(first.body.search).toEqual({ total: 34, ranked: 34 });
    expect(first.body.pages).toBe(2);
    expect(first.body.jobs.slice(0, JOBS).map((job) => job.title)).toEqual(
      Array.from({ length: JOBS }, () => "Backend Engineer"),
    );
    const scores = [...first.body.fits, ...second.body.fits].map((fit) => fit.score);
    expect(scores).toHaveLength(34);
    expect(scores).toEqual([...scores].sort((a, b) => b - a));
    expect(new Set([...first.body.jobs, ...second.body.jobs].map((job) => job.id)).size).toBe(34);
    expect(first.text).not.toContain("greenhouse.io");
    expect((await get("best=1&level=boss")).status).toBe(400);
  });

  it("never sends an apply link", async () => {
    const user = await signInAs();
    await addResume(user.id);
    expect((await get("best=1")).text).not.toContain("greenhouse.io");
  });

  it("refuses bad ids and pages", async () => {
    await signInAs();
    expect((await get("ids=")).status).toBe(400);
    expect((await get("best=1&page=0")).status).toBe(400);
  });
});
