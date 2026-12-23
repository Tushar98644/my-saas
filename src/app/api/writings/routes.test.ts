import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ApiErrorBody } from "@/lib/api/types";
import {
  cookieJar,
  jsonRequest,
  resetDb,
  setPlan,
  signInAs as signInFree,
  signInOnPro,
} from "@/features/auth/lib/test-helpers";
import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { users, writings as letters } from "@/db/schema";
import { COVER_LETTER_CHARS } from "@/features/resume/lib/schema";
import {
  WRITING_LIMITS,
  type Writing,
  type WritingResponse,
  type WritingsResponse,
} from "@/features/letters/lib/schema";
import { DELETE, PATCH } from "./[id]/route";
import { GET, POST } from "./route";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);

const signInAs = async (email: string) => setPlan(await signInFree(email), "pro");

const LETTER = {
  kind: "letter",
  resumeId: "resume-1",
  resumeTitle: "Maya Chen",
  company: "Northwind",
  role: "Product Designer",
  jobUrl: "jobs.example.com/42",
  text: "Dear Northwind team,\n\nI design tools people use every day.\n\nBest regards,\nMaya Chen",
  warnings: ["Add the number of users you mean."],
};

const create = (body: unknown) => POST(jsonRequest("/api/writings", body));

function patch(id: string, body: unknown) {
  return PATCH(
    new Request(`http://localhost/api/writings/${id}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ id }) },
  );
}

async function list(query = ""): Promise<WritingsResponse> {
  return (await (
    await GET(new Request(`http://localhost/api/writings${query}`))
  ).json()) as WritingsResponse;
}

async function kept(body: unknown): Promise<Writing> {
  const res = await create(body);
  expect(res.status).toBe(201);
  return ((await res.json()) as WritingResponse).writing;
}

async function errorOf(res: Response) {
  return ((await res.json()) as ApiErrorBody).error;
}

describe("/api/writings", () => {
  beforeEach(async () => {
    await resetDb();
    cookieJar.clear();
  });

  it("offers Pro on Free instead of saving, like the letter route", async () => {
    await signInFree("maya@example.com");
    const res = await create(LETTER);
    expect(res.status).toBe(402);
    expect(await errorOf(res)).toEqual({
      code: "upgrade_required",
      message: "Cover letters come with Pro. Get Pro from $6.",
    });
    expect(await list()).toEqual({ ok: true, writings: [], total: 0 });
  });

  it("saves letters on Pro, newest first, with a clean link", async () => {
    await signInOnPro("maya@example.com");
    const saved = await kept(LETTER);
    expect(saved).toMatchObject({
      kind: "letter",
      company: "Northwind",
      jobUrl: "https://jobs.example.com/42",
      warnings: ["Add the number of users you mean."],
      demo: false,
    });
    expect(saved.text).toContain("\n\nBest regards,\nMaya Chen");

    const second = await kept({ ...LETTER, company: "Acme" });
    const { writings, total } = await list();
    expect(total).toBe(2);
    expect(new Set(writings.map((item) => item.id))).toEqual(new Set([saved.id, second.id]));
  });

  it("refuses one more at the number, says so, and lets every letter kept be read and deleted", async () => {
    const maya = await signInAs("maya@example.com");
    const db = await getDb();
    const rows = Array.from({ length: WRITING_LIMITS.perUser + 1 }, (_, at) => ({
      id: crypto.randomUUID(),
      userId: maya.id,
      kind: "letter" as const,
      body: "Dear team",
      createdAt: at,
      updatedAt: at,
    }));
    await db.insert(letters).values(rows);
    const refused = await create(LETTER);
    expect(refused.status).toBe(400);
    expect(await errorOf(refused)).toEqual({
      code: "bad_request",
      message:
        "You can keep up to 500 cover letters. Delete some old ones on your Applications page to save more.",
    });
    expect((await patch(rows[0]!.id, { text: "Dear team, again" })).status).toBe(200);

    // All of them can be read, a part at a time, and the oldest removed, which makes room for a new one.
    const read: Writing[] = [];
    for (let left = rows.length; left > 0;) {
      const last = read.at(-1);
      const part = await list(last && `?before=${last.createdAt}.${last.id}`);
      expect(part.total).toBe(left);
      expect(part.writings.length).toBeLessThanOrEqual(WRITING_LIMITS.listed);
      read.push(...part.writings);
      left -= part.writings.length;
    }
    expect(read.map(({ id }) => id)).toEqual(rows.map(({ id }) => id).reverse());
    expect((await list("?before=nonsense")).ok).toBe(false);

    const remove = (id: string) =>
      DELETE(new Request("http://localhost/x", { method: "DELETE" }), {
        params: Promise.resolve({ id }),
      });
    cookieJar.clear();
    await signInFree("sam@example.com");
    await remove(rows[0]!.id);
    cookieJar.clear();
    await signInAs("maya@example.com");
    expect((await list()).total).toBe(rows.length);
    for (const { id } of rows.slice(0, 2)) expect((await remove(id)).status).toBe(200);
    expect((await list()).total).toBe(rows.length - 2);
    expect((await create(LETTER)).status).toBe(201);
  });

  it("turns away bodies that break the rules", async () => {
    await signInAs("maya@example.com");
    for (const body of [
      { ...LETTER, text: "   " },
      { ...LETTER, text: "x".repeat(COVER_LETTER_CHARS + 1) },
      { ...LETTER, kind: "answer" },
      { ...LETTER, kind: "outreach" },
      { ...LETTER, kind: "essay" },
    ]) {
      expect((await create(body)).status).toBe(400);
    }
    const res = await create({ ...LETTER, jobUrl: "not a link" });
    expect(res.status).toBe(201);
    expect(((await res.json()) as WritingResponse).writing.jobUrl).toBe("");
  });

  it("edits for the owner only, and lets a lapsed plan edit what it kept", async () => {
    const maya = await signInAs("maya@example.com");
    const { writing } = (await (await create(LETTER)).json()) as WritingResponse;

    const edited = await patch(writing.id, { text: "Dear team,\n\nShorter now." });
    expect(edited.status).toBe(200);
    expect(((await edited.json()) as WritingResponse).writing.text).toBe(
      "Dear team,\n\nShorter now.",
    );
    expect((await patch(writing.id, { text: "y".repeat(COVER_LETTER_CHARS + 1) })).status).toBe(
      400,
    );

    cookieJar.clear();
    await signInAs("sam@example.com");
    expect((await patch(writing.id, { text: "Mine now" })).status).toBe(404);
    expect((await list()).writings).toEqual([]);

    cookieJar.clear();
    await signInAs("maya@example.com");
    await (await getDb()).update(users).set({ plan: "free" }).where(eq(users.id, maya.id));
    expect((await patch(writing.id, { text: "Still mine to edit." })).status).toBe(200);
    expect((await create(LETTER)).status).toBe(402);
  });

  it("keeps the first six warnings and trims a long one, since they only advise", async () => {
    await signInAs("maya@example.com");
    const warnings = [
      "w".repeat(400),
      ...Array.from({ length: 7 }, (_, i) => `Check line ${i + 1}.`),
    ];
    const saved = await kept({ ...LETTER, warnings });
    expect(saved.warnings).toHaveLength(6);
    expect(saved.warnings[0]).toHaveLength(300);
    expect(saved.warnings[5]).toBe("Check line 5.");
  });
});
