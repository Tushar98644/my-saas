import { eq, sql } from "drizzle-orm";
import { beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { getDb } from "@/db/client";
import { resumes, usage, users, userSettings } from "@/db/schema";
import type { ApiErrorBody, PutResumeResponse, ResumesResponse } from "@/lib/api/types";
import { cookieJar, resetDb, setPlan, signInAs } from "@/features/auth/lib/test-helpers";
import type { SessionUser } from "@/features/auth/lib/types";
import {
  MAX_RESUMES_PER_USER,
  FREE_SPARE_COPIES,
  MAX_TAILORED_COPIES,
  RESUME_LIMITS,
  resumeLimit,
} from "@/config/plans";
import { createSampleResume } from "@/features/resume/lib/sample";
import { newBullet, newExperience, type Resume } from "@/features/resume/lib/schema";
import {
  MAX_KNOWN_RESUMES,
  RESUMES_HELD,
  type ResumeAnswer,
  type ResumeList,
} from "@/features/resume/lib/sync/api-types";
import { deleteUserData } from "@/features/auth/lib/users";
import {
  listBackups,
  MAX_DELETED_IDS_LISTED,
  MAX_TOMBSTONES_PER_USER,
  saveBackup,
  TOMBSTONE_MAX_AGE_MS,
} from "./backups";
import { DELETE, GET as GET_ONE, PUT } from "./[id]/route";
import { GET, POST } from "./route";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);

function resume(overrides: Partial<Resume> = {}): Resume {
  return { ...createSampleResume(1_000), ...overrides };
}

const context = (id: string) => ({ params: Promise.resolve({ id }) });

function put(
  body: unknown,
  id: string,
  contentType = "application/json",
  base?: number,
): Promise<Response> {
  const query = base === undefined ? "" : `?base=${base}`;
  const req = new Request(`http://localhost/api/resumes/${encodeURIComponent(id)}${query}`, {
    method: "PUT",
    headers: { "content-type": contentType },
    body: JSON.stringify(body),
  });
  return PUT(req, context(id));
}

const save = (item: Resume) => put(item, item.id);

function listSince(body: unknown, contentType = "application/json"): Promise<Response> {
  return POST(
    new Request("http://localhost/api/resumes", {
      method: "POST",
      headers: { "content-type": contentType },
      body: JSON.stringify(body),
    }),
  );
}

function remove(id: string): Promise<Response> {
  return DELETE(
    new Request(`http://localhost/api/resumes/${encodeURIComponent(id)}`, { method: "DELETE" }),
    context(id),
  );
}

async function listed(): Promise<Omit<ResumesResponse, "ok">> {
  const res = await GET();
  expect(res.status).toBe(200);
  const { resumes: items, deletedIds } = (await res.json()) as ResumesResponse;
  return { resumes: items, deletedIds };
}

async function list(): Promise<Resume[]> {
  return (await listed()).resumes;
}

async function saved(res: Response): Promise<PutResumeResponse> {
  expect(res.status).toBe(200);
  return (await res.json()) as PutResumeResponse;
}

async function tombstonesOf(userId: string): Promise<{ id: string; deletedAt: number }[]> {
  const db = await getDb();
  const [row] = await db
    .select({ map: userSettings.deletedResumes })
    .from(userSettings)
    .where(eq(userSettings.userId, userId));
  return Object.entries(row?.map ?? {}).map(([id, deletedAt]) => ({ id, deletedAt }));
}

async function insertTombstones(userId: string, rows: { id: string; deletedAt: number }[]) {
  const db = await getDb();
  const map = Object.fromEntries(rows.map((row) => [row.id, row.deletedAt]));
  await db
    .insert(userSettings)
    .values({ userId, deletedResumes: map, updatedAt: 1 })
    .onConflictDoUpdate({
      target: userSettings.userId,
      set: {
        deletedResumes: sql`coalesce(${userSettings.deletedResumes}, '{}') || ${JSON.stringify(map)}::jsonb`,
      },
    });
}

async function signIn(email: string, plan: "free" | "pro" | "max" = "pro"): Promise<SessionUser> {
  const user = await signInAs(email);
  return plan === "free" ? user : setPlan(user, plan);
}

// No plan on sale reaches the per-account cap, but accounts kept from the old Max plan hold up to it.
// Lifting Pro's number for one test lets it fill that many.
function liftProLimit(to: number): void {
  const limits = RESUME_LIMITS as { pro: number };
  const before = limits.pro;
  limits.pro = to;
  onTestFinished(() => {
    limits.pro = before;
  });
}

// Straight into the table: hundreds of saves would take the test too long.
async function insertResumes(
  userId: string,
  count: number,
  overrides: Partial<Resume> = {},
): Promise<Resume[]> {
  const items = Array.from({ length: count }, (_, i) =>
    resume({ updatedAt: 10_000 + i, ...overrides }),
  );
  const db = await getDb();
  await db.insert(resumes).values(
    items.map((data) => ({
      userId,
      id: data.id,
      data,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    })),
  );
  return items;
}

async function errorOf(res: Response): Promise<ApiErrorBody["error"]> {
  return ((await res.json()) as ApiErrorBody).error;
}

const DAY_MS = 24 * 60 * 60 * 1_000;

beforeEach(async () => {
  await resetDb();
  cookieJar.clear();
});

describe("/api/resumes", () => {
  it("saves, lists newest first, and never caches the list", async () => {
    await signIn("ada@example.com");
    const older = resume({ title: "Older", updatedAt: 2_000 });
    const newer = resume({ title: "Newer", updatedAt: 3_000 });
    expect((await save(newer)).status).toBe(200);
    const res = await save(older);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true, deleted: false });

    const get = await GET();
    expect(get.headers.get("Cache-Control")).toBe("no-store");
    expect(((await get.json()) as ResumesResponse).resumes).toEqual([newer, older]);
  });

  it("updates in place and ignores an older copy arriving late", async () => {
    await signIn("ada@example.com");
    const first = resume({ title: "First draft", updatedAt: 2_000 });
    await save(first);
    const edited = { ...first, title: "Second draft", updatedAt: 5_000 };
    expect((await save(edited)).status).toBe(200);
    expect((await save(edited)).status).toBe(200);
    expect((await save(first)).status).toBe(200);

    expect(await list()).toEqual([edited]);
  });

  it("keeps each account's resumes apart, even under the same id", async () => {
    const shared = resume({ title: "Ada's resume" });
    await signIn("ada@example.com");
    await save(shared);

    await signIn("grace@example.com");
    expect(await list()).toEqual([]);
    const graces = { ...shared, title: "Grace's resume" };
    await save(graces);
    expect(await list()).toEqual([graces]);
    expect((await remove(shared.id)).status).toBe(200);
    expect(await list()).toEqual([]);

    await signIn("ada@example.com");
    expect(await list()).toEqual([shared]);
  });

  it("deletes only the given resume and succeeds when it's already gone", async () => {
    await signIn("ada@example.com");
    const keep = resume({ title: "Keep" });
    const drop = resume({ title: "Drop" });
    await save(keep);
    await save(drop);

    const res = await remove(drop.id);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(await list()).toEqual([keep]);
    expect((await remove(drop.id)).status).toBe(200);
    expect((await remove("x".repeat(500))).status).toBe(200);
  });

  it("rejects a body whose id doesn't match the address", async () => {
    await signIn("ada@example.com");
    const item = resume();
    const res = await put(item, "some-other-id");
    expect(res.status).toBe(400);
    expect((await errorOf(res)).code).toBe("bad_request");
    expect(await list()).toEqual([]);
  });

  it("rejects invalid resumes, bad ids and non-JSON bodies", async () => {
    await signIn("ada@example.com");
    const item = resume();
    expect((await put({ ...item, version: 2 }, item.id)).status).toBe(400);
    expect((await put({ ...item, id: "x".repeat(65) }, "x".repeat(65))).status).toBe(400);
    expect((await put(item, item.id, "text/plain")).status).toBe(415);
    expect(await list()).toEqual([]);
  });

  it(`keeps at most ${MAX_RESUMES_PER_USER} resumes per account`, async () => {
    const user = await signIn("ada@example.com");
    liftProLimit(MAX_RESUMES_PER_USER);
    const saved = await insertResumes(user.id, MAX_RESUMES_PER_USER);

    const extra = await save(resume({ updatedAt: 99_000 }));
    expect(extra.status).toBe(429);
    expect(await errorOf(extra)).toEqual({
      code: "limit_reached",
      message: `Pro keeps ${MAX_RESUMES_PER_USER} resumes. Delete one to save another.`,
    });

    const first = saved[0];
    if (!first) throw new Error("no resumes saved");
    expect((await save({ ...first, title: "Updated", updatedAt: 50_000 })).status).toBe(200);
    expect(await list()).toHaveLength(MAX_RESUMES_PER_USER);

    await signIn("grace@example.com");
    expect((await save(resume())).status).toBe(200);
  });

  it("refuses a resume too big to back up", async () => {
    await signIn("ada@example.com");
    const long = "Shipped a feature that customers loved and wrote about it at length. "
      .repeat(14)
      .slice(0, 1_000);
    const experience = Array.from({ length: 3 }, () => ({
      ...newExperience(),
      bullets: Array.from({ length: 40 }, () => newBullet(long)),
    }));
    const huge = resume({ experience });
    const res = await save(huge);
    expect(res.status).toBe(413);
    expect((await errorOf(res)).code).toBe("too_large");
    expect(await list()).toEqual([]);
  });

  it("writes nothing for an account deleted after the save was signed in", async () => {
    const user = await signIn("ada@example.com");
    const item = resume();
    await deleteUserData(user.id);

    expect(await saveBackup(user.id, item, Date.now(), MAX_RESUMES_PER_USER)).toMatchObject({
      status: "no_user",
    });
    const db = await getDb();
    expect(await db.select().from(resumes).where(eq(resumes.userId, user.id))).toEqual([]);
  });

  it("skips stored rows that no longer pass the schema", async () => {
    const user = await signIn("ada@example.com");
    const good = resume();
    await save(good);
    const db = await getDb();
    await db.insert(resumes).values([
      {
        userId: user.id,
        id: "not-an-object",
        data: sql`'"just text"'::jsonb`,
        createdAt: 1,
        updatedAt: 9_000,
      },
      {
        userId: user.id,
        id: "old-shape",
        data: sql`${JSON.stringify({ id: "old-shape" })}::jsonb`,
        createdAt: 1,
        updatedAt: 9_000,
      },
    ]);

    expect(await list()).toEqual([good]);
  });
});

describe("Free's resume limit", () => {
  const own = (overrides: Partial<Resume> = {}) => resume({ source: "import", ...overrides });

  it(`refuses a new resume past ${RESUME_LIMITS.free} on Free with the upgrade prompt`, async () => {
    await signIn("ada@example.com", "free");
    const first = own({ title: "First" });
    expect(await saved(await save(first))).toEqual({ ok: true, deleted: false, first: true });

    const second = await save(own({ title: "Second" }));
    expect(second.status).toBe(402);
    expect(await errorOf(second)).toEqual({
      code: "upgrade_required",
      message: "Free keeps 1 resume. Get Pro from $6.",
    });
    expect(await list()).toEqual([first]);

    const edited = { ...first, title: "First, edited", updatedAt: 9_000 };
    expect((await save(edited)).status).toBe(200);
    expect(await list()).toEqual([edited]);

    await remove(first.id);
    expect((await save(own({ title: "Another" }))).status).toBe(200);
  });

  it("marks only the account's first resume of its own as first, never a sample or a tailored copy", async () => {
    await signIn("ada@example.com", "pro");
    expect(await saved(await save(resume({ updatedAt: 2_000 })))).toEqual({
      ok: true,
      deleted: false,
    });
    const tailored = own({ source: "tailored", title: "PM at Stripe" });
    expect(await saved(await save(tailored))).toEqual({ ok: true, deleted: false });

    const mine = own({ title: "Mine" });
    expect(await saved(await save(mine))).toEqual({ ok: true, deleted: false, first: true });
    // Saving it again, or another one, is not the first any more.
    const edited = { ...mine, title: "Mine, edited", updatedAt: 9_000 };
    expect(await saved(await save(edited))).toEqual({ ok: true, deleted: false });
    expect(await saved(await save(own({ title: "Second" })))).toEqual({ ok: true, deleted: false });
  });

  it("keeps a sample beside Free's one resume, in a slot of its own", async () => {
    await signIn("ada@example.com", "free");
    const sample = resume({ updatedAt: 2_000 });
    const mine = own({ title: "Mine" });
    expect((await save(sample)).status).toBe(200);
    expect((await save(mine)).status).toBe(200);
    expect(await list()).toEqual([sample, mine]);

    expect((await save(own({ title: "Another of mine" }))).status).toBe(402);
    expect((await save(resume({ title: "Second sample" }))).status).toBe(402);
    expect(await list()).toHaveLength(2);
  });

  it("keeps tailored copies beside the resumes of their own, on Free and on Pro", async () => {
    const user = await signIn("ada@example.com", "free");
    const mine = own({ title: "Mine" });
    const first = own({ source: "tailored", title: "PM at Stripe" });
    const second = own({ source: "tailored", title: "PM at Linear" });
    expect((await save(mine)).status).toBe(200);
    expect((await save(first)).status).toBe(200);
    expect((await save(second)).status).toBe(200);
    expect(await list()).toHaveLength(3);
    expect((await save(own({ title: "Another of mine" }))).status).toBe(402);
    // A tailored copy can't turn into a resume of Free's own past its one.
    expect((await save({ ...first, source: "import", updatedAt: 9_000 })).status).toBe(402);

    await setPlan(user, "pro");
    for (let i = 1; i < resumeLimit("pro"); i++)
      expect((await save(own({ updatedAt: 10_000 + i }))).status).toBe(200);
    expect((await save(own({ title: "One more" }))).status).toBe(429);
    expect((await save(own({ source: "tailored", title: "One more" }))).status).toBe(200);
  });

  it("refuses Free's copies that Otto never made, past a few, and takes the ones it did", async () => {
    const user = await signIn("ada@example.com", "free");
    const copy = () => own({ source: "tailored", title: "PM at Stripe" });
    for (let i = 0; i < FREE_SPARE_COPIES; i++) expect((await save(copy())).status).toBe(200);
    expect((await save(copy())).status).toBe(402);

    const db = await getDb();
    await db
      .insert(usage)
      .values({ subject: user.id, feature: "tailor", period: "2026-12", count: 1 });
    expect((await save(copy())).status).toBe(200);
    expect((await save(copy())).status).toBe(402);

    await setPlan(user, "pro");
    expect((await save(copy())).status).toBe(200);
  });

  it(`keeps ${MAX_TAILORED_COPIES} tailored copies on any plan, all of them editable, and says to delete some`, async () => {
    for (const [email, plan] of [
      ["free@example.com", "free"],
      ["pro@example.com", "pro"],
    ] as const) {
      const user = await signIn(email, plan);
      const copies = await insertResumes(user.id, MAX_TAILORED_COPIES, { source: "tailored" });
      const db = await getDb();
      const made = { subject: user.id, feature: "tailor", period: "2026-12" };
      await db.insert(usage).values({ ...made, count: MAX_TAILORED_COPIES });
      const extra = own({ source: "tailored", title: "One more", updatedAt: 99_000 });
      const refused = await save(extra);
      expect(refused.status).toBe(429);
      expect(await errorOf(refused)).toEqual({
        code: "limit_reached",
        message: "Your account keeps 150 tailored copies. Delete some old ones to make room.",
        reason: "copies",
      });

      const oldest = copies[0]!;
      expect((await save({ ...oldest, title: "Edited", updatedAt: 50_000 })).status).toBe(200);
      expect((await save(own({ title: "Mine" }))).status).toBe(200);
      await remove(oldest.id);
      expect((await save(extra)).status).toBe(200);
    }
  });

  it("checks a copy that changes kind like a new one, so it can't slip past either count", async () => {
    await signIn("ada@example.com", "free");
    const sample = resume({ updatedAt: 2_000 });
    const mine = own({ title: "Mine" });
    await save(sample);
    await save(mine);

    expect((await save({ ...sample, source: "import", updatedAt: 3_000 })).status).toBe(402);
    expect((await save({ ...mine, source: "sample", updatedAt: 3_000 })).status).toBe(402);
    expect(await list()).toEqual([sample, mine]);

    const edited = { ...sample, title: "Sample, edited", updatedAt: 4_000 };
    expect((await save(edited)).status).toBe(200);
    await remove(mine.id);
    expect((await save({ ...edited, source: "import", updatedAt: 5_000 })).status).toBe(200);
  });

  it("keeps every resume usable on Free after a paid plan ends, but adds no more", async () => {
    const user = await signIn("ada@example.com", "pro");
    const kept = [own({ updatedAt: 3_000 }), own({ updatedAt: 2_000 }), own({ updatedAt: 1_500 })];
    for (const item of kept) await save(item);
    const db = await getDb();
    await db
      .update(users)
      .set({ plan: "free", planStatus: "canceled" })
      .where(eq(users.id, user.id));

    expect(await list()).toEqual(kept);
    const edited = { ...kept[2]!, title: "Still mine", updatedAt: 5_000 };
    expect((await save(edited)).status).toBe(200);
    expect((await list())[0]).toEqual(edited);
    expect((await save(own({ updatedAt: 6_000 }))).status).toBe(402);
    expect(await list()).toHaveLength(3);
  });
});

describe("each plan's resume cap", () => {
  const own = (overrides: Partial<Resume> = {}) => resume({ source: "import", ...overrides });
  const PRO_FULL = "Pro keeps 25 resumes. Delete one to save another.";

  async function fill(total: number, from = 10_000): Promise<Resume[]> {
    const items = Array.from({ length: total }, (_, i) => own({ updatedAt: from + i }));
    for (const item of items) expect((await save(item)).status).toBe(200);
    return items;
  }

  it("keeps Pro's number on Pro, and says what to do at it", async () => {
    await signIn("pro@example.com");
    const [first] = await fill(resumeLimit("pro"));
    const extra = await save(own({ title: "One more" }));
    expect(extra.status).toBe(429);
    expect(await errorOf(extra)).toEqual({ code: "limit_reached", message: PRO_FULL });
    expect(await list()).toHaveLength(resumeLimit("pro"));

    await remove(first!.id);
    expect((await save(own({ title: "One more" }))).status).toBe(200);
  });

  it("keeps every resume of an account over Pro's number (kept from the old Max plan), saves edits to them, and adds again only under Pro's number", async () => {
    const limits = RESUME_LIMITS as { pro: number };
    const proLimit = limits.pro;
    await signIn("ada@example.com");
    limits.pro = 50;
    const kept = await fill(40);
    limits.pro = proLimit;
    expect(await list()).toHaveLength(40);

    const first = kept[0]!;
    const edited = { ...first, title: "Edited over the cap", updatedAt: 60_000 };
    expect(await saved(await save(edited))).toEqual({ ok: true, deleted: false });
    const again = { ...edited, title: "Edited from this copy", updatedAt: 61_000 };
    expect(await saved(await put(again, again.id, "application/json", 60_000))).toEqual({
      ok: true,
      deleted: false,
    });
    expect((await list()).find((item) => item.id === first.id)?.title).toBe(
      "Edited from this copy",
    );

    expect((await save(own({ title: "New" }))).status).toBe(429);
    for (const item of kept.slice(1, 40 - resumeLimit("pro") + 2)) await remove(item.id);
    expect(await list()).toHaveLength(resumeLimit("pro") - 1);
    expect((await save(own({ title: "New" }))).status).toBe(200);
    expect((await save(own({ title: "Newer" }))).status).toBe(429);
  });
});

describe("/api/resumes deletions", () => {
  it("remembers a deletion so another device's copy can't bring it back", async () => {
    const user = await signIn("ada@example.com");
    const keep = resume({ title: "Keep" });
    const drop = resume({ title: "Drop", updatedAt: 2_000 });
    await save(keep);
    await save(drop);

    expect((await remove(drop.id)).status).toBe(200);
    expect(await tombstonesOf(user.id)).toEqual([{ id: drop.id, deletedAt: expect.any(Number) }]);

    const res = await save({
      ...drop,
      title: "Edited on device B",
      updatedAt: Date.now() + 60_000,
    });
    expect(await saved(res)).toEqual({ ok: true, deleted: true });
    expect(await listed()).toEqual({ resumes: [keep], deletedIds: [drop.id] });

    expect(await saved(await save(drop))).toEqual({ ok: true, deleted: true });
    expect(await list()).toEqual([keep]);
  });

  it("lists deletions newest first and caps the list", async () => {
    const user = await signIn("ada@example.com");
    const first = resume();
    const second = resume();
    await save(first);
    await save(second);
    await remove(first.id);
    await remove(second.id);
    const ids = (await listed()).deletedIds;
    expect(new Set(ids)).toEqual(new Set([first.id, second.id]));

    const now = Date.now();
    await insertTombstones(
      user.id,
      Array.from({ length: MAX_DELETED_IDS_LISTED + 20 }, (_, i) => ({
        id: `old-${String(i).padStart(4, "0")}`,
        deletedAt: now - DAY_MS - i,
      })),
    );
    const capped = (await listed()).deletedIds;
    expect(capped).toHaveLength(MAX_DELETED_IDS_LISTED);
    expect(new Set(capped.slice(0, 2))).toEqual(new Set([first.id, second.id]));
    expect(capped[2]).toBe("old-0000");
    expect(capped.at(-1)).toBe(`old-${String(MAX_DELETED_IDS_LISTED - 3).padStart(4, "0")}`);
  });

  it("leaves no tombstone for a resume that was never backed up", async () => {
    const user = await signIn("ada@example.com");
    const neverSaved = resume();
    expect((await remove(neverSaved.id)).status).toBe(200);
    expect(await tombstonesOf(user.id)).toEqual([]);
    expect(await saved(await save(neverSaved))).toEqual({ ok: true, deleted: false });
    expect(await list()).toEqual([neverSaved]);
  });

  it("keeps each account's deletions apart, even under the same id", async () => {
    const shared = resume({ title: "Same id" });
    const ada = await signIn("ada@example.com");
    await save(shared);
    await remove(shared.id);

    const grace = await signIn("grace@example.com");
    expect((await listed()).deletedIds).toEqual([]);
    expect(await saved(await save(shared))).toEqual({ ok: true, deleted: false });
    expect(await list()).toEqual([shared]);
    expect(await tombstonesOf(grace.id)).toEqual([]);

    await remove(resume().id);
    await remove(shared.id);
    expect(await tombstonesOf(grace.id)).toEqual([
      { id: shared.id, deletedAt: expect.any(Number) },
    ]);
    expect(await tombstonesOf(ada.id)).toEqual([{ id: shared.id, deletedAt: expect.any(Number) }]);

    await signIn("ada@example.com");
    expect(await listed()).toEqual({ resumes: [], deletedIds: [shared.id] });
  });

  it("prunes tombstones older than the retention window when deleting", async () => {
    const user = await signIn("ada@example.com");
    const now = Date.now();
    await insertTombstones(user.id, [
      { id: "expired", deletedAt: now - TOMBSTONE_MAX_AGE_MS - DAY_MS },
      { id: "recent", deletedAt: now - DAY_MS },
    ]);
    const item = resume();
    await save(item);
    await remove(item.id);

    const ids = (await tombstonesOf(user.id)).map((row) => row.id).sort();
    expect(ids).toEqual(["recent", item.id].sort());
  });

  it(`keeps at most ${MAX_TOMBSTONES_PER_USER} tombstones per account, dropping the oldest`, async () => {
    const user = await signIn("ada@example.com");
    const now = Date.now();
    await insertTombstones(
      user.id,
      Array.from({ length: MAX_TOMBSTONES_PER_USER }, (_, i) => ({
        id: `t-${String(i).padStart(4, "0")}`,
        deletedAt: now - DAY_MS - i,
      })),
    );
    const item = resume();
    await save(item);
    await remove(item.id);

    const rows = await tombstonesOf(user.id);
    expect(rows).toHaveLength(MAX_TOMBSTONES_PER_USER);
    const ids = new Set(rows.map((row) => row.id));
    expect(ids.has(item.id)).toBe(true);
    expect(ids.has(`t-${String(MAX_TOMBSTONES_PER_USER - 1).padStart(4, "0")}`)).toBe(false);
    expect(ids.has("t-0000")).toBe(true);
  });
});

describe("/api/resumes edits and the copy they were made on", () => {
  it("writes an edit made on the account's current copy", async () => {
    await signIn("ada@example.com");
    const first = resume({ title: "First", updatedAt: 2_000 });
    await save(first);
    const transaction = vi.spyOn(await getDb(), "transaction");
    onTestFinished(() => transaction.mockRestore());
    const res = await put(
      { ...first, title: "Second", updatedAt: 3_000 },
      first.id,
      "application/json",
      2_000,
    );
    expect(await saved(res)).toEqual({ ok: true, deleted: false });
    // An autosave is one statement: no lock, no limit checks.
    expect(transaction).not.toHaveBeenCalled();
    expect((await list())[0]?.title).toBe("Second");
  });

  it("says when the account moved on since, and writes nothing", async () => {
    await signIn("ada@example.com");
    const first = resume({ title: "First", updatedAt: 2_000 });
    await save(first);
    await save({ ...first, title: "From the laptop", updatedAt: 3_000 });

    const fromPhone = { ...first, title: "From the phone", updatedAt: 9_000 };
    const stale = { ok: true, deleted: false, stale: true };
    expect(await saved(await put(fromPhone, first.id, "application/json", 2_000))).toEqual(stale);
    expect(await saved(await save({ ...first, title: "Late", updatedAt: 2_500 }))).toEqual(stale);
    expect((await list())[0]?.title).toBe("From the laptop");
  });

  it("takes the copy it already holds, sent again, as saved and writes nothing", async () => {
    await signIn("ada@example.com");
    const first = resume({ title: "First", updatedAt: 2_000 });
    await save(first);
    const edited = { ...first, title: "Edited", updatedAt: 3_000 };
    const savedNow = { ok: true, deleted: false };
    expect(await saved(await put(edited, first.id, "application/json", 2_000))).toEqual(savedNow);

    const again = { ...edited, title: "Same version, other text" };
    expect(await saved(await put(again, first.id, "application/json", 2_000))).toEqual(savedNow);
    expect(await saved(await save(again))).toEqual(savedNow);
    expect((await list())[0]?.title).toBe("Edited");
  });

  it("saves a new resume whatever base it names, and ignores a base that isn't a version", async () => {
    await signIn("ada@example.com");
    const item = resume();
    expect(await saved(await put(item, item.id, "application/json", 123))).toEqual({
      ok: true,
      deleted: false,
    });
    const req = new Request(`http://localhost/api/resumes/${item.id}?base=soon`, {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ ...item, title: "Edited", updatedAt: 5_000 }),
    });
    expect(await saved(await PUT(req, context(item.id)))).toEqual({ ok: true, deleted: false });
    expect((await list())[0]?.title).toBe("Edited");
  });
});

describe("POST /api/resumes", () => {
  it("sends in full only the resumes whose version differs from the browser's", async () => {
    await signIn("ada@example.com");
    const same = resume({ title: "Same", updatedAt: 2_000 });
    const changed = resume({ title: "Changed", updatedAt: 3_000 });
    const onlyThere = resume({ title: "Only in the account", updatedAt: 4_000 });
    const deleted = resume({ title: "Deleted" });
    for (const item of [same, changed, onlyThere, deleted]) await save(item);
    await remove(deleted.id);

    const res = await listSince({
      known: { [same.id]: 2_000, [changed.id]: 1_000, "not-hers": 5 },
    });

    expect(res.status).toBe(200);
    expect(res.headers.get("Cache-Control")).toBe("no-store");
    expect(await res.json()).toEqual({
      ok: true,
      resumes: [onlyThere, changed],
      unchanged: [same.id],
      deletedIds: [deleted.id],
      older: [],
      more: false,
    });
  });

  it("only names the tailored copies past the newest, unless the browser holds one, and hands each over whole", async () => {
    const user = await signIn("ada@example.com");
    const tailor = { jobTitle: "PM", company: "Stripe", createdAt: 1_000, coverLetter: "Dear" };
    const copies = await insertResumes(user.id, RESUMES_HELD + 3, {
      source: "tailored",
      tailor: { ...tailor, baseResumeId: "base", summary: "", keywords: [] } as never,
    });
    const mine = resume({ source: "import", updatedAt: 2_000 });
    await save(mine);
    const [held, older] = [copies[0]!, copies[1]!];

    const body = (await (await listSince({ known: { [held.id]: 1 } })).json()) as ResumeList;

    expect(body.older?.map(({ id }) => id)).toEqual([copies[2]!.id, older.id]);
    expect(body.older?.[1]).toEqual({
      id: older.id,
      title: older.title,
      updatedAt: older.updatedAt,
      tailor: { jobTitle: "PM", company: "Stripe", createdAt: 1_000 },
      letter: true,
    });
    const whole = body.resumes.map(({ id }) => id);
    expect(whole).toHaveLength(RESUMES_HELD + 2);
    expect(whole).toEqual(expect.arrayContaining([held.id, mine.id]));
    expect(body.deletedIds).toEqual([]);

    const one = await GET_ONE(new Request("http://localhost/api/resumes/x"), context(older.id));
    expect(((await one.json()) as ResumeAnswer).resume.id).toBe(older.id);
    await signIn("grace@example.com");
    const hers = await GET_ONE(new Request("http://localhost/api/resumes/x"), context(older.id));
    expect(hers.status).toBe(404);
  });

  it("sends a list too big for one answer in parts, losing none of it", async () => {
    const user = await signIn("ada@example.com");
    const all = await insertResumes(user.id, 6);
    const known: Record<string, number> = {};
    let reads = 0;
    for (let more = true; more; reads++) {
      const part = await listBackups(user.id, known, JSON.stringify(all[0]).length * 2.5);
      expect(part.resumes.length).toBeGreaterThan(0);
      for (const { id, updatedAt } of part.resumes) known[id] = updatedAt;
      more = part.more;
    }
    expect(reads).toBeGreaterThan(1);
    expect(Object.keys(known).sort()).toEqual(all.map(({ id }) => id).sort());
  });

  it("needs a session and a valid list", async () => {
    expect((await listSince({ known: {} })).status).toBe(401);
    await signIn("ada@example.com");
    expect((await listSince({ known: { a: -1 } })).status).toBe(400);
    const tooMany = Object.fromEntries(
      Array.from({ length: MAX_KNOWN_RESUMES + 1 }, (_, i) => [`id-${i}`, 1]),
    );
    expect((await listSince({ known: tooMany })).status).toBe(400);
    expect((await listSince({ known: {} }, "text/plain")).status).toBe(415);
  });
});
