import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { MAX_RESUMES_PER_USER } from "@/config/plans";
import { getDb } from "@/db/client";
import { applications, savedPosts, writings } from "@/db/schema";
import { GET as listApplications } from "@/app/api/applications/route";
import { GET as readWorkProfile } from "@/app/api/profile/route";
import { saveBackup } from "@/app/api/resumes/backups";
import { DELETE as deleteResume } from "@/app/api/resumes/[id]/route";
import { POST as listResumes } from "@/app/api/resumes/route";
import { GET as readSavedPosts } from "@/app/api/saved-posts/route";
import { GET as readAccountSetup } from "@/app/api/setup/route";
import { GET as readWritings } from "@/app/api/writings/route";
import {
  listFromVersions,
  type ApiSeeds,
  type ResumeVersions,
  type SeedKey,
} from "@/lib/api/seeds";
import type { ApplicationsResponse } from "@/lib/api/types";
import { APPLICATION_LIMITS } from "@/features/applications/lib/schema";
import { cookieJar, resetDb, setPlan, signInAs } from "@/features/auth/lib/test-helpers";
import { signedIn } from "@/features/auth/lib/session";
import type { SessionUser } from "@/features/auth/lib/types";
import { createSampleResume } from "@/features/resume/lib/sample";
import { frameReads, listRows } from "./account-rows";
import { dashboardSeeds } from "./seeds";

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

// As the layout asks: for the signed-in account.
async function seedsOf(user: SessionUser, path: string): Promise<ApiSeeds> {
  const account = await signedIn({ reads: frameReads });
  if (!account) throw new Error("signed out");
  return dashboardSeeds(user, path, account.rows);
}

const keysOf = (seeds: ApiSeeds) => Object.keys(seeds).sort();

const routeJson = async (res: Response | Promise<Response>) =>
  (await res).json() as Promise<unknown>;

describe("dashboardSeeds", () => {
  it("answers each read exactly as its route would", async () => {
    const user = await signIn();
    const seeds = await seedsOf(user, "/dashboard/applications?view=board");

    expect(await seeds.workProfile).toEqual(await routeJson(readWorkProfile()));
    expect(await seeds.accountSetup).toEqual(await routeJson(readAccountSetup()));
    expect(await seeds.writings).toEqual(await routeJson(readWritings()));
    expect(await seeds.applications).toEqual(
      await routeJson(listApplications(new Request("http://localhost/api/applications"))),
    );
    expect(await seeds.savedPosts).toEqual(await routeJson(readSavedPosts()));
  });

  it("carries the frame's reads everywhere, and a page's lists only where it draws them", async () => {
    const user = await signIn();
    const frame: SeedKey[] = ["accountSetup", "resumeVersions", "workProfile"];
    const lists: SeedKey[] = [...frame, "applications", "applicationsNext", "savedJobs"];
    expect(keysOf(await seedsOf(user, "/dashboard/account"))).toEqual(frame);
    expect(keysOf(await seedsOf(user, "/dashboard/jobs"))).toEqual(lists.sort());
    expect(keysOf(await seedsOf(user, "/dashboard/applications"))).toEqual(
      [...lists, "savedPosts", "writings"].sort(),
    );
  });

  // The owner's limit (2026-12-21): 2 a page, the sign-in's own read included.
  it("reads the database twice for a page with lists, and once for one without", async () => {
    const user = await signIn();
    const asked = vi.spyOn(PGlite.prototype, "query");
    const count = async (path: string) => {
      asked.mockClear();
      await Promise.all(Object.values(await seedsOf(user, path)));
      return asked.mock.calls.length;
    };
    expect(await count("/dashboard/applications")).toBe(2);
    expect(await count("/dashboard")).toBe(2);
    expect(await count("/dashboard/account")).toBe(1);
    asked.mockRestore();
  });

  it("reads the letters and saved posts for the applications page alone", async () => {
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
    const seeds = await seedsOf(user, "/dashboard/applications");
    expect(await seeds.writings).toEqual(await routeJson(readWritings()));
    expect(await seeds.writings).toMatchObject({ total: 2 });
    expect(await seeds.savedPosts).toEqual(await routeJson(readSavedPosts()));
    const home = await listRows(user, { saved: false, tracker: false });
    expect(home).toMatchObject({ writings: [], savedPosts: [], savedJobs: [] });
  });

  it("carries the applications and the letters only on the pages that draw them as they open", async () => {
    const user = await signIn();
    for (const path of [
      "/dashboard",
      "/dashboard/resumes",
      "/dashboard/jobs",
      "/dashboard/applications",
      "/dashboard/applications/a1",
    ]) {
      expect(keysOf(await seedsOf(user, path))).toContain("applications");
    }
    for (const path of ["/dashboard/account", "/dashboard/trash", "/dashboard/applicationsx"]) {
      expect(keysOf(await seedsOf(user, path))).not.toContain("applications");
    }
    expect(keysOf(await seedsOf(user, "/dashboard/applications"))).toContain("writings");
    for (const path of ["/dashboard", "/dashboard/resumes", "/dashboard/jobs"]) {
      expect(keysOf(await seedsOf(user, path))).not.toContain("writings");
    }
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
    expect(await (await seedsOf(user, "/dashboard/applications")).applicationsNext).toBeNull();

    const more = APPLICATION_LIMITS.pageSize + 2;
    await db.insert(applications).values(Array.from({ length: more }, (_, at) => row(at + 2)));
    const seeds = await seedsOf(user, "/dashboard/applications");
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
    expect((await seedsOf(user, "/dashboard/account")).applicationsNext).toBeUndefined();
  });

  it("leaves out the reads a Free account's pages never make", async () => {
    const user = await signIn("free");
    const home = keysOf(await seedsOf(user, "/dashboard"));
    for (const key of ["savedJobs", "writings"]) {
      expect(home).not.toContain(key);
    }
    expect(keysOf(await seedsOf(user, "/dashboard/applications"))).toContain("writings");
  });

  it("answers null when the lists can't be read, so the browser asks for itself", async () => {
    const user = await signIn();
    const gone = await seedsOf({ ...user, id: randomUUID() }, "/dashboard");
    expect(await gone.applications).toBeNull();
    expect(await (await seedsOf(user, "/dashboard")).resumeVersions).toEqual({
      resumes: [],
      deletedIds: [],
    });
  });

  it("lists resume versions that rebuild POST /api/resumes' answer when the browser is current", async () => {
    const user = await signIn();
    const kept = { ...createSampleResume(1_000), title: "Kept", updatedAt: 2_000 };
    const newer = { ...createSampleResume(1_000), title: "Newer", updatedAt: 3_000 };
    const gone = { ...createSampleResume(1_000), title: "Gone" };
    for (const resume of [kept, newer, gone]) {
      await saveBackup(user.id, resume, Date.now(), MAX_RESUMES_PER_USER);
    }
    await deleteResume(
      new Request(`http://localhost/api/resumes/${gone.id}`, { method: "DELETE" }),
      {
        params: Promise.resolve({ id: gone.id }),
      },
    );

    const versions = (await (await seedsOf(user, "/dashboard")).resumeVersions) as ResumeVersions;
    const known = { [kept.id]: 2_000, [newer.id]: 3_000, "local-only": 9 };
    const answer = await routeJson(
      listResumes(
        new Request("http://localhost/api/resumes", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ known }),
        }),
      ),
    );

    expect(listFromVersions(versions, known)).toEqual(answer);
    expect(listFromVersions(versions, { [kept.id]: 2_000, [newer.id]: 2_500 })).toBeNull();
  });
});
