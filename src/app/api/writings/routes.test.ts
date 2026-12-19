import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ApiErrorBody } from "@/lib/api/types";
import {
  cookieJar,
  jsonRequest,
  resetDb,
  setPlan,
  signInAs as signInFree,
  signInOnTrial,
} from "@/lib/auth/test-helpers";
import { eq } from "drizzle-orm";
import { getDb } from "@/db/client";
import { users } from "@/db/schema";
import { COVER_LETTER_CHARS } from "@/lib/resume/schema";
import type { Writing, WritingResponse, WritingsResponse } from "@/lib/writings/schema";
import { PATCH } from "./[id]/route";
import { GET, POST } from "./route";

vi.mock("next/headers", async () => (await import("@/lib/auth/test-helpers")).nextHeadersMock);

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

async function list(): Promise<WritingsResponse> {
  return (await (await GET()).json()) as WritingsResponse;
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

  it("needs a signed-in account", async () => {
    const res = await GET();
    expect(res.status).toBe(401);
    expect(res.headers.get("cache-control")).toBe("no-store");
    expect((await create(LETTER)).status).toBe(401);
    expect((await patch(crypto.randomUUID(), { text: "Hi" })).status).toBe(401);
  });

  it("offers the trial on Free instead of saving, like the letter route", async () => {
    await signInFree("maya@example.com");
    const res = await create(LETTER);
    expect(res.status).toBe(402);
    expect(await errorOf(res)).toEqual({
      code: "upgrade_required",
      message: "Cover letters and answers come with Pro. Get Pro from $12.",
    });
    expect(await list()).toEqual({ ok: true, writings: [], total: 0 });
  });

  it("saves letters on the trial, newest first, with a clean link", async () => {
    await signInOnTrial("maya@example.com");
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
