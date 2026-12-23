import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { passCheck } from "@/features/human-check/components/human-check";
import { HUMAN_HEADER } from "./request-id";
import { tools } from "./tools";
import type { ApiErrorBody } from "./types";

vi.mock("@/features/human-check/components/human-check", () => ({ passCheck: vi.fn() }));

const check = {
  siteKey: "site",
  action: "check",
  words: { title: "One quick check", text: "", cancel: "Not now", failed: "" },
};
const refusal = (error: ApiErrorBody["error"], status = 429) =>
  Response.json({ ok: false, error }, { status });
const asked = () => refusal({ code: "human_check", message: "Very busy.", reason: "busy", check });
const BUSY = { code: "rate_limited", reason: "busy", message: "Very busy.", status: 429 };

let answers: Response[] = [];
const fetched = vi.fn<(path: string, init: RequestInit) => Promise<Response>>();
const file = new File(["%PDF-1.7"], "cv.pdf");

beforeEach(() => {
  vi.stubGlobal("fetch", fetched);
  fetched.mockReset().mockImplementation(async () => answers.shift()!);
  vi.mocked(passCheck).mockReset().mockResolvedValue("proof");
});
afterEach(() => vi.unstubAllGlobals());

describe("a tool past the day's total", () => {
  it("sends the same upload once more with the proof, and gives its answer", async () => {
    answers = [asked(), Response.json({ ok: true, report: "read" })];
    await expect(tools.checkFile(file, "cv.pdf")).resolves.toMatchObject({ report: "read" });
    expect(passCheck).toHaveBeenCalledExactlyOnceWith(check);
    const [[path, first], [again, second]] = fetched.mock.calls as [
      [string, RequestInit],
      [string, RequestInit],
    ];
    expect([path, again]).toEqual(["/api/check", "/api/check"]);
    expect(new Headers(first.headers).has(HUMAN_HEADER)).toBe(false);
    expect(new Headers(second.headers).get(HUMAN_HEADER)).toBe("proof");
    expect(second.body).toBe(first.body);
  });

  it("keeps a JSON call's type beside the proof", async () => {
    answers = [asked(), Response.json({ ok: true })];
    await tools.requestCode("ada@example.com");
    const { headers, body } = fetched.mock.calls[1]![1];
    expect(new Headers(headers).get("content-type")).toBe("application/json");
    expect(body).toBe('{"email":"ada@example.com"}');
  });

  it("asks once only: refused again, it is the refusal every tool knows", async () => {
    answers = [asked(), asked(), asked()];
    await expect(tools.readJob({ url: "https://a.example/1" })).rejects.toMatchObject(BUSY);
    expect(fetched).toHaveBeenCalledTimes(2);
    expect(passCheck).toHaveBeenCalledOnce();
  });

  it.each([
    ["the visitor closes the check", () => vi.mocked(passCheck).mockResolvedValue(null)],
    ["the check can't be shown", () => vi.mocked(passCheck).mockRejectedValue(new Error("gone"))],
  ])("doesn't repeat the call when %s", async (_case, arrange) => {
    arrange();
    answers = [asked()];
    await expect(tools.importFile(file)).rejects.toMatchObject(BUSY);
    expect(fetched).toHaveBeenCalledOnce();
  });

  it("passes on what the repeated call failed with", async () => {
    answers = [asked(), refusal({ code: "parse_failed", message: "Empty." }, 422)];
    await expect(tools.importFile(file)).rejects.toMatchObject({ code: "parse_failed" });
  });

  it("shows no check for any other refusal", async () => {
    answers = [refusal({ code: "rate_limited", message: "That's all for today." })];
    await expect(tools.importFile(file)).rejects.toMatchObject({
      message: "That's all for today.",
    });
    expect(passCheck).not.toHaveBeenCalled();
  });
});
