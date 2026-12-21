import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { MODERATION_MODEL } from "@/lib/ai/moderation";
import type { ApiErrorBody, FixRequestBody, FixResponse } from "@/lib/api/types";
import { cookieJar, jsonRequest, resetDb, signInAs } from "@/features/auth/lib/test-helpers";
import { resetEnvForTests } from "@/lib/env";
import { getUsage } from "@/features/billing/lib/usage/usage";
import { POST as fixRoute } from "./fix/route";

vi.mock(
  "next/headers",
  async () => (await import("@/features/auth/lib/test-helpers")).nextHeadersMock,
);
vi.mock("next/cache", () => ({
  revalidateTag: () => {},
  revalidatePath: () => {},
  unstable_cache: <T>(load: () => Promise<T>) => load,
}));

const EXPLICIT = "graphic sex scene";
const FIX_BODY: FixRequestBody = {
  bullet: "Responsible for managing the company blog",
  role: { title: "Marketing Manager", company: "Northwind" },
};

type ChatBody = { model: string; messages: { content: string }[] };

let guard: (text: string) => string | Promise<string>;
let suggestion: string;
const checked: string[] = [];

const fetchMock = vi.fn(async (_input: string | URL | Request, init?: RequestInit) => {
  const body = JSON.parse(String(init?.body)) as ChatBody;
  if (body.model === MODERATION_MODEL) {
    const text = body.messages[0]?.content ?? "";
    checked.push(text);
    return Response.json({ choices: [{ message: { content: await guard(text) } }] });
  }
  const answer = { issues: ["Says what you were given"], questions: [], suggestion };
  return Response.json({
    choices: [{ finish_reason: "stop", message: { content: JSON.stringify(answer) } }],
    usage: { prompt_tokens: 100, completion_tokens: 20 },
  });
});

const flagsExplicit = (text: string) => (text.includes(EXPLICIT) ? "unsafe\nS12" : "unsafe\nS7");

async function errorOf(res: Response): Promise<ApiErrorBody["error"]> {
  return ((await res.json()) as ApiErrorBody).error;
}

function logs(): string {
  return JSON.stringify([
    ...vi.mocked(console.warn).mock.calls,
    ...vi.mocked(console.info).mock.calls,
  ]);
}

beforeEach(async () => {
  vi.stubGlobal("fetch", fetchMock);
  fetchMock.mockClear();
  checked.length = 0;
  guard = () => "safe";
  suggestion = "Ran the company blog";
  vi.stubEnv("OPENROUTER_API_KEY", "sk-or-test");
  resetEnvForTests();
  await resetDb();
  cookieJar.clear();
  vi.spyOn(console, "warn").mockImplementation(() => {});
  vi.spyOn(console, "info").mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
  resetEnvForTests();
});

describe("what Otto writes", () => {
  it("refuses a line fix the safety check blocks, like any refusal, and gives the fix back", async () => {
    const user = await signInAs("free@example.com");
    suggestion = `Wrote a ${EXPLICIT} for the blog`;
    guard = flagsExplicit;

    const res = await fixRoute(jsonRequest("/api/fix", FIX_BODY));
    expect(res.status).toBe(422);
    expect(await errorOf(res)).toMatchObject({
      code: "ai_refused",
      message: "Otto can't help with that line. Try rewording it.",
    });
    expect((await getUsage(user)).fix.used).toBe(0);
    expect(checked.join("\n")).toContain(EXPLICIT);
    expect(logs()).toContain("moderation.blocked");
    expect(logs()).toContain("ai.fix");
    expect(logs()).not.toContain(EXPLICIT);
  });

  it("still answers when the safety model times out", async () => {
    await signInAs("free@example.com");
    suggestion = "Ran the sexual health clinic blog";
    guard = () => Promise.reject(new DOMException("timed out", "TimeoutError"));

    const res = await fixRoute(jsonRequest("/api/fix", FIX_BODY));
    expect(res.status).toBe(200);
    expect(((await res.json()) as FixResponse).result.suggestion).toBe(suggestion);
    expect(logs()).toContain("moderation.unavailable");
  });
});

describe("word pre-check on what Otto writes", () => {
  it("doesn't call the safety model for an ordinary line", async () => {
    await signInAs("free@example.com");
    const res = await fixRoute(jsonRequest("/api/fix", FIX_BODY));
    expect(res.status).toBe(200);
    expect(checked).toHaveLength(0);
  });
});
