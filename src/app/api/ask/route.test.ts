import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { ASK_LIMITS } from "@/config/plans";
import { getDb } from "@/db/client";
import { applications, resumes, usage } from "@/db/schema";
import { runStructured } from "@/lib/ai/client";
import { AIError } from "@/lib/ai/types";
import type { ApiErrorBody } from "@/lib/api/types";
import { ASK_FEATURE, ASK_TOTAL_PERIOD } from "@/lib/ask/usage";
import type { AskResponse } from "@/lib/ask/types";
import {
  cookieJar,
  createUser,
  jsonRequest,
  resetDb,
  setPlan,
  signInAs,
} from "@/lib/auth/test-helpers";
import { resetEnvForTests } from "@/lib/env";
import { createSampleResume } from "@/lib/resume/sample";
import { POST } from "./route";

vi.mock("next/headers", async () => (await import("@/lib/auth/test-helpers")).nextHeadersMock);
vi.mock("@/lib/ai/client", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/ai/client")>()),
  runStructured: vi.fn(async () => ({
    answer: "You've sent 2 applications.",
    links: ["applications"],
  })),
}));

function ask(
  body: unknown = { question: "How many applications have I sent?" },
  headers: Record<string, string> = {},
) {
  const req = jsonRequest("/api/ask", body);
  for (const [name, value] of Object.entries(headers)) req.headers.set(name, value);
  return POST(req);
}

async function addApplication(
  userId: string,
  company: string,
  status: "applied" | "interview" = "applied",
) {
  const now = Date.now();
  await (await getDb()).insert(applications).values({
    id: randomUUID(),
    userId,
    company,
    role: "Engineer",
    appliedAt: now,
    status,
    stageReached: status,
    statusChangedAt: now,
    createdAt: now,
    updatedAt: now,
  });
}

async function addResume(userId: string, title: string) {
  const now = Date.now();
  const resume = { ...createSampleResume(), title };
  await (
    await getDb()
  )
    .insert(resumes)
    .values({ userId, id: resume.id, data: resume, createdAt: now, updatedAt: now });
}

const sentMessage = () => String(vi.mocked(runStructured).mock.lastCall?.[0].user ?? "");

async function askCount(userId: string, period: string): Promise<number> {
  const [row] = await (
    await getDb()
  )
    .select({ count: usage.count })
    .from(usage)
    .where(
      and(eq(usage.subject, userId), eq(usage.feature, ASK_FEATURE), eq(usage.period, period)),
    );
  return row?.count ?? 0;
}

beforeEach(async () => {
  await resetDb();
  cookieJar.clear();
  vi.mocked(runStructured).mockClear();
  vi.stubEnv("OPENROUTER_API_KEY", "sk-or-test");
  resetEnvForTests();
});

describe("POST /api/ask guards", () => {
  it.each<Record<string, string>>([
    { "sec-fetch-site": "cross-site" },
    { origin: "https://evil.example" },
  ])("refuses a request from another site (%o)", async (headers) => {
    await signInAs();
    expect((await ask(undefined, headers)).status).toBe(403);
    expect(runStructured).not.toHaveBeenCalled();
  });

  it("refuses a body that isn't JSON", async () => {
    await signInAs();
    const res = await POST(jsonRequest("/api/ask", {}, { contentType: "text/plain" }));
    expect(res.status).toBe(415);
  });

  it("asks a signed-out visitor to sign in", async () => {
    const res = await ask();
    expect(res.status).toBe(401);
    expect(((await res.json()) as ApiErrorBody).error.code).toBe("unauthorized");
  });

  it("refuses an empty or overlong question without spending one", async () => {
    const user = await signInAs();
    expect((await ask({ question: " " })).status).toBe(400);
    expect((await ask({ question: "x".repeat(501) })).status).toBe(400);
    expect(await askCount(user.id, ASK_TOTAL_PERIOD)).toBe(0);
  });

  it("says Otto is unavailable, without spending a question, when the AI key isn't set", async () => {
    const user = await signInAs();
    vi.stubEnv("OPENROUTER_API_KEY", undefined);
    resetEnvForTests();
    const res = await ask();
    expect(res.status).toBe(502);
    expect(await askCount(user.id, ASK_TOTAL_PERIOD)).toBe(0);
  });

  it("slows down a burst of questions", async () => {
    await setPlan(await signInAs(), "pro");
    const statuses: number[] = [];
    for (let i = 0; i < 7; i++) statuses.push((await ask()).status);
    expect(statuses.slice(0, 6)).toEqual([200, 200, 200, 200, 200, 200]);
    expect(statuses[6]).toBe(429);
  });
});

describe("POST /api/ask answers from the account's own data only", () => {
  it("sends the model this user's numbers and never another user's", async () => {
    const other = await createUser("bob@example.com");
    await addApplication(other.id, "Secret Corp", "interview");
    await addResume(other.id, "Bob's private resume");
    const user = await signInAs("ada@example.com");
    await addApplication(user.id, "Acme");
    await addApplication(user.id, "Globex", "interview");
    await addResume(user.id, "Ada's resume");

    const res = await ask();
    expect(res.status).toBe(200);
    const body = (await res.json()) as AskResponse;
    expect(body).toMatchObject({
      answer: "You've sent 2 applications.",
      links: ["applications"],
      usage: { used: 1, limit: ASK_LIMITS.free, period: null },
    });
    expect(res.headers.get("cache-control")).toBe("no-store");

    const message = sentMessage();
    expect(message).toContain("Acme");
    expect(message).toContain("Globex");
    expect(message).toContain("Ada's resume");
    expect(message).toContain('"total":2');
    expect(message).not.toContain("Secret Corp");
    expect(message).not.toContain("Bob's private resume");
    // The resume's contact details are swapped for placeholders before the model sees them.
    const sample = createSampleResume();
    if (sample.basics.email) expect(message).not.toContain(sample.basics.email);
  });

  it("answers an account with nothing in it, and marks no data as empty rather than made up", async () => {
    await signInAs();
    expect((await ask({ question: "Which jobs fit me?" })).status).toBe(200);
    const message = sentMessage();
    expect(message).toContain('"total":0');
    expect(message).toContain("<question>\nWhich jobs fit me?\n</question>");
  });
});

describe("POST /api/ask limits", () => {
  it(`gives Free ${ASK_LIMITS.free} questions in total, then the Pro prompt's code`, async () => {
    const user = await signInAs();
    for (let i = 0; i < ASK_LIMITS.free; i++) expect((await ask()).status).toBe(200);
    vi.mocked(runStructured).mockClear();
    const res = await ask();
    expect(res.status).toBe(429);
    expect(((await res.json()) as ApiErrorBody).error.code).toBe("limit_reached");
    expect(runStructured).not.toHaveBeenCalled();
    expect(await askCount(user.id, ASK_TOTAL_PERIOD)).toBe(ASK_LIMITS.free);
  });

  it("counts Pro's questions by the month, against Pro's number", async () => {
    const user = await setPlan(await signInAs(), "pro");
    const body = (await (await ask()).json()) as AskResponse;
    expect(body.usage).toMatchObject({ used: 1, limit: ASK_LIMITS.pro });
    expect(body.usage.period?.kind).toBe("month");
    expect(await askCount(user.id, ASK_TOTAL_PERIOD)).toBe(0);
  });

  it("gives the question back when the model fails or refuses", async () => {
    const user = await signInAs();
    vi.mocked(runStructured).mockRejectedValueOnce(new AIError("unavailable", "timed out"));
    expect((await ask()).status).toBe(502);
    vi.mocked(runStructured).mockRejectedValueOnce(new AIError("refused", "declined"));
    const refused = await ask();
    expect(refused.status).toBe(422);
    expect(((await refused.json()) as ApiErrorBody).error.code).toBe("ai_refused");
    expect(await askCount(user.id, ASK_TOTAL_PERIOD)).toBe(0);
  });
});
