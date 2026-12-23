import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { ask, count, Unread } from "./http";

const answers = vi.fn<(url: string, init: RequestInit) => Promise<Response>>();
beforeEach(() => {
  answers.mockReset();
  vi.stubGlobal("fetch", answers);
  const soon = setTimeout;
  vi.stubGlobal("setTimeout", (go: () => void) => soon(go, 0));
});
afterEach(() => vi.unstubAllGlobals());

const status = (code: number, headers = {}) => new Response("", { status: code, headers });
const failure = () => ask("It", "https://x.test").catch((error: unknown) => error);

it("tries once more when the service is busy or down, and never a third time", async () => {
  answers.mockResolvedValueOnce(status(503)).mockResolvedValueOnce(Response.json({ a: 1 }));
  expect((await ask("It", "https://x.test")).body).toEqual({ a: 1 });
  answers.mockImplementation(async () => status(500));
  expect(await failure()).toEqual(new Unread("It answered 500", 0, 500));
  expect(answers).toHaveBeenCalledTimes(4);
});

it("asks only once when it is refused, times out or is told to wait long", async () => {
  answers.mockResolvedValueOnce(status(403));
  expect(await failure()).toEqual(new Unread("It answered 403", 0, 403));
  answers.mockRejectedValueOnce(new DOMException("late", "TimeoutError"));
  expect(await failure()).toEqual(new Unread("It did not answer"));
  answers.mockResolvedValueOnce(status(429, { "retry-after": "900" }));
  expect(await failure()).toMatchObject({ message: "It answered 429", waitMs: 900_000 });
  expect(answers).toHaveBeenCalledTimes(3);
  expect(answers.mock.calls[0]?.[1].signal).toBeInstanceOf(AbortSignal);
});

it("takes no half answer and no odd number", async () => {
  answers.mockResolvedValueOnce(new Response('{"summary":[{'));
  expect(await failure()).toEqual(new Unread("It gave half an answer"));
  for (const odd of [null, "5", -1, NaN, undefined]) expect(() => count(odd, "It")).toThrow(Unread);
});
