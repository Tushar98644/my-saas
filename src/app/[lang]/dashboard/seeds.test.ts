import { randomUUID } from "node:crypto";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_RESUMES_PER_USER } from "@/config/plans";
import { getDb } from "@/db/client";
import { countStatements } from "@/db/testing";
import { applications, savedJobs, savedPosts, writings } from "@/db/schema";
import { GET as listApplications } from "@/app/api/applications/route";
import { GET as readWorkProfile } from "@/app/api/profile/route";
import { saveBackup } from "@/app/api/resumes/backups";
import { DELETE as deleteResume } from "@/app/api/resumes/[id]/route";
import { POST as listResumes } from "@/app/api/resumes/route";
import { GET as readSavedPosts } from "@/app/api/saved-posts/route";
import { GET as readAccountSetup } from "@/app/api/setup/route";
import { GET as readWritings } from "@/app/api/writings/route";
import { listFromVersions, type ResumeVersions } from "@/lib/api/seeds";
import type { ApplicationsResponse } from "@/lib/api/types";
import { APPLICATION_LIMITS } from "@/features/applications/lib/schema";
import { cookieJar, resetDb, setPlan, signInAs } from "@/features/auth/lib/test-helpers";
import { signedIn } from "@/features/auth/lib/session";
import type { SessionUser } from "@/features/auth/lib/types";
import { createSampleResume } from "@/features/resume/lib/sample";
import type { KnownResumes } from "@/features/resume/lib/sync/api-types";
import { startReads } from "./account-rows";
import { startSeeds } from "./seeds";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);

beforeEach(async () => {
  await resetDb();
  cookieJar.clear();
});

async function signIn(plan: "free" | "pro" = "pro"): Promise<SessionUser> {
  const user = await signInAs("ada@example.com");
  return plan === "free" ? user : setPlan(user, plan);
}

// As POST /api/start asks: for the signed-in account, and the resume versions its browser holds.
async function seedsOf(user: SessionUser, synced: KnownResumes = {}) {
  const account = await signedIn({ reads: (id, now) => startReads(id, now, { synced }) });
  if (!account) throw new Error("signed out");
  return startSeeds(user, account.rows, true);
}

const routeJson = async (res: Response | Promise<Response>) =>
  (await res).json() as Promise<unknown>;

describe("startSeeds", () => {
  it("answers each read exactly as its route would", async () => {
    const user = await signIn();
    const seeds = await seedsOf(user);

    expect(await seeds.workProfile).toEqual(await routeJson(readWorkProfile()));
    expect(await seeds.accountSetup).toEqual(await routeJson(readAccountSetup()));
    expect(await seeds.writings).toEqual(
      await routeJson(readWritings(new Request("http://localhost/api/writings"))),
    );
    expect(await seeds.applications).toEqual(
      await routeJson(listApplications(new Request("http://localhost/api/applications"))),
    );
    expect(await seeds.savedPosts).toEqual(await routeJson(readSavedPosts()));
  });

  // The owner's limit (2026-12-22): 3 a page, the sign-in's own read included, and Matches needs the other two.
  it("reads the database once for everything", async () => {
    const user = await signIn();
    expect((await countStatements(() => seedsOf(user)))[1]).toBe(1);
  });

  it("carries the letters and saved posts", async () => {
    const user = await signIn();
    const db = await getDb();
    const at = Date.now();
    const letter = { userId: user.id, kind: "letter" as const, body: "Dear Acme" };
    await db
      .insert(writings)
      .values(
        [1, 2].map((n) => ({ ...letter, id: randomUUID(), createdAt: at + n, updatedAt: at + n })),
      );
    await db.insert(savedPosts).values({
      id: randomUUID(),
      userId: user.id,
      url: "https://acme.example/1",
      urlKey: "a".repeat(43),
      savedAt: at,
      updatedAt: at,
    });
    // The same job saved on Otto: both answers say so.
    const jobId = randomUUID();
    const job = { url: "https://acme.example/1" } as never;
    await db.insert(savedJobs).values({ userId: user.id, jobId, savedAt: at, job });
    const seeds = await seedsOf(user);
    expect(await seeds.savedPosts).toMatchObject({ posts: [{ jobId }] });
    expect(await seeds.writings).toEqual(
      await routeJson(readWritings(new Request("http://localhost/api/writings"))),
    );
    expect(await seeds.writings).toMatchObject({ total: 2 });
    expect(await seeds.savedPosts).toEqual(await routeJson(readSavedPosts()));
  });

  it("carries the page after the first for an account past one page, and nothing below it", async () => {
    const user = await signIn();
    const db = await getDb();
    const row = (at: number) => ({
      id: randomUUID(),
      userId: user.id,
      company: `Company ${at}`,
      appliedAt: at,
      statusChangedAt: at,
      createdAt: at,
      updatedAt: at,
    });
    await db.insert(applications).values([row(1)]);
    expect(await (await seedsOf(user)).applicationsNext).toBeNull();

    const more = APPLICATION_LIMITS.pageSize + 2;
    await db.insert(applications).values(Array.from({ length: more }, (_, at) => row(at + 2)));
    const seeds = await seedsOf(user);
    const first = (await seeds.applications) as ApplicationsResponse;
    const cursor = first.nextCursor ?? "";
    expect(cursor).not.toBe("");
    expect(await seeds.applicationsNext).toEqual({
      cursor,
      page: await routeJson(
        listApplications(
          new Request(`http://localhost/api/applications?cursor=${encodeURIComponent(cursor)}`),
        ),
      ),
    });
  });

  it("rebuilds POST /api/resumes' answer, with only what the browser lacks in full", async () => {
    const user = await signIn();
    expect((await seedsOf(user)).resumeVersions).toEqual({ resumes: [], deletedIds: [] });
    const kept = { ...createSampleResume(1_000), title: "Kept", updatedAt: 2_000 };
    const newer = { ...createSampleResume(1_000), title: "Newer", updatedAt: 3_000 };
    const gone = { ...createSampleResume(1_000), title: "Gone" };
    for (const resume of [kept, newer, gone]) {
      await saveBackup(user.id, resume, Date.now(), MAX_RESUMES_PER_USER);
    }
    await deleteResume(
      new Request(`http://localhost/api/resumes/${gone.id}`, { method: "DELETE" }),
      { params: Promise.resolve({ id: gone.id }) },
    );
    const versionsFor = async (synced: KnownResumes) =>
      (await seedsOf(user, synced)).resumeVersions as ResumeVersions;
    const answerFor = (known: KnownResumes) =>
      routeJson(
        listResumes(
          new Request("http://localhost/api/resumes", {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ known }),
          }),
        ),
      );

    const current = { [kept.id]: 2_000, [newer.id]: 3_000, "local-only": 9 };
    const versions = await versionsFor(current);
    expect(versions.resumes.some(({ resume }) => resume)).toBe(false);
    expect(listFromVersions(versions, current)).toEqual(await answerFor(current));
    const behind = { ...current, [newer.id]: 2_500 };
    expect(listFromVersions(await versionsFor(behind), behind)).toEqual(await answerFor(behind));
    expect(listFromVersions(await versionsFor({}), {})).toEqual(await answerFor({}));
    // Edited here since its last save: its version isn't the one the browser said it had, so it asks the route.
    expect(listFromVersions(versions, { ...current, [kept.id]: 2_100 })).toBeNull();
  });
});
