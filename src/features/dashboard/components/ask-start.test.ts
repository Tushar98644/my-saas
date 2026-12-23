import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ASKS_KEY, FACTS_KEY, MATCHES_KEY } from "@/lib/queries/keys";
import { NOTES_KEY } from "@/lib/analytics/keys";
import { ASK_START } from "./ask-start";

// The page's first script as a browser runs it: what it asks, how it reads the two lines, and when it asks once more.

type Asked = Record<string, unknown> & { later: { jobs: unknown; facts: boolean } };
type Page = { ottoStart?: Promise<unknown>; ottoLater?: Promise<unknown>; ottoOpened?: string };

const storage = (items: Record<string, unknown> = {}) => {
  const kept = new Map(Object.entries(items).map(([key, value]) => [key, JSON.stringify(value)]));
  return {
    getItem: (key: string) => kept.get(key) ?? null,
    removeItem: (key: string) => void kept.delete(key),
  };
};

function run(
  answers: ((signal: AbortSignal) => Promise<Response>)[],
  { local = {}, tab = {}, path = "/dashboard/jobs" }: Record<string, never> | Options = {},
) {
  const asked: Asked[] = [];
  const page: Page = {};
  const fetching = (_: string, init: { body: string; signal: AbortSignal }) => {
    asked.push(JSON.parse(init.body) as Asked);
    const answer = answers[asked.length - 1];
    return answer ? answer(init.signal) : Promise.reject(new TypeError("No answer"));
  };
  new Function(
    ...["window", "document", "location", "localStorage", "sessionStorage", "fetch"],
    ASK_START,
  )(
    page,
    { cookie: "otto_si=12345678" },
    { pathname: path, search: "" },
    storage(local),
    storage(tab),
    fetching,
  );
  return { page, asked };
}
type Options = { local?: Record<string, unknown>; tab?: Record<string, unknown>; path?: string };

// An answer in pieces cut anywhere, even inside a letter.
const inPieces = (text: string, size = 3) =>
  Promise.resolve(
    new Response(
      new ReadableStream({
        start(out) {
          const bytes = new TextEncoder().encode(text);
          for (let at = 0; at < bytes.length; at += size) out.enqueue(bytes.slice(at, at + size));
          out.close();
        },
      }),
    ),
  );
const FIRST = { me: { user: { name: "Zoë" } }, seeds: {} };
const LATER = { matches: null, facts: { jobs: {} } };

beforeEach(() => void vi.useFakeTimers());
afterEach(() => void vi.useRealTimers());

describe("the app's first question", () => {
  it("reads the lists from the first line and the rest from the second", async () => {
    const { page } = run([() => inPieces(`${JSON.stringify(FIRST)}\n${JSON.stringify(LATER)}`)]);
    expect(await page.ottoStart).toEqual(FIRST);
    expect(await page.ottoLater).toEqual(LATER);
  });

  it("has the lists before the second line is there", async () => {
    let end = () => {};
    const { page } = run([
      () =>
        Promise.resolve(
          new Response(
            new ReadableStream({
              start(out) {
                const text = new TextEncoder();
                out.enqueue(text.encode(`${JSON.stringify(FIRST)}\n`));
                end = () => {
                  out.enqueue(text.encode(JSON.stringify(LATER)));
                  out.close();
                };
              },
            }),
          ),
        ),
    ]);
    expect(await page.ottoStart).toEqual(FIRST);
    end();
    expect(await page.ottoLater).toEqual(LATER);
  });

  it("takes an answer of one line", async () => {
    const { page } = run([() => Promise.resolve(Response.json(FIRST))]);
    expect(await page.ottoStart).toEqual(FIRST);
    expect(await page.ottoLater).toBeNull();
  });

  it("asks once more after a failure, and then gives up", async () => {
    const broken = () => Promise.resolve(new Response("", { status: 500 }));
    const again = run([broken, () => Promise.resolve(Response.json(FIRST))]);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(await again.page.ottoStart).toEqual(FIRST);
    expect(again.asked[1]).toEqual(again.asked[0]);

    const never = run([broken, broken]);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(await never.page.ottoStart).toBeNull();
    expect(never.asked).toHaveLength(2);
  });

  it("counts no second visit when the first try may have arrived, and asks a refusal once", async () => {
    const notes = { at: 1, session: "s", items: [] };
    const slow = run(
      [
        () => Promise.reject(new DOMException("Too slow", "TimeoutError")),
        () => Promise.resolve(Response.json(FIRST)),
      ],
      { local: { [NOTES_KEY]: notes } },
    );
    await vi.advanceTimersByTimeAsync(1_000);
    expect(await slow.page.ottoStart).toEqual(FIRST);
    expect(slow.asked[0]).toMatchObject({ notes });
    expect(slow.asked[1]).toMatchObject({ back: true });
    expect(slow.asked[1]).not.toHaveProperty("notes");

    const refused = run([() => Promise.resolve(new Response("", { status: 429 }))]);
    await vi.advanceTimersByTimeAsync(1_000);
    expect(await refused.page.ottoStart).toBeNull();
    expect(refused.asked).toHaveLength(1);
  });

  it("gives up on a slow first line, never on the second", async () => {
    const hangs = (first: string) => (signal: AbortSignal) =>
      Promise.resolve(
        new Response(
          new ReadableStream({
            start(out) {
              if (first) out.enqueue(new TextEncoder().encode(first));
              signal.addEventListener("abort", () => out.error(new DOMException("", "AbortError")));
              setTimeout(() => {
                if (signal.aborted) return;
                out.enqueue(new TextEncoder().encode(JSON.stringify(LATER)));
                out.close();
              }, 9_000);
            },
          }),
        ),
      );
    const slow = run([hangs("")]);
    const { page, asked } = run([hangs(`${JSON.stringify(FIRST)}\n`)]);
    expect(await page.ottoStart).toEqual(FIRST);
    await vi.advanceTimersByTimeAsync(9_500);
    expect(await page.ottoLater).toEqual(LATER);
    expect(asked).toHaveLength(1);
    expect(slow.asked).toHaveLength(2);
  });

  it("asks for the page's own matches and facts, unless they are here", async () => {
    const answer = () => Promise.resolve(Response.json(FIRST));
    const body = { page: 1, filters: { q: "nurse" } };
    const later = (options: Options) => run([answer], options).asked[0]!.later;
    expect(later({})).toEqual({ jobs: true, facts: true });
    const asks = { [ASKS_KEY]: { jobs: body, dashboard: { page: 1 } } };
    expect(later({ local: asks })).toEqual({ jobs: body, facts: true });
    expect(later({ local: asks, path: "/es/dashboard" }).jobs).toEqual({ page: 1 });
    const shown = (at: number, of: object, locked = false) => ({
      ...asks,
      [MATCHES_KEY]: { at, queryKey: ["job-matches", "me", of], data: { locked } },
    });
    expect(later({ local: shown(Date.now(), body), tab: { [FACTS_KEY]: { at: 1 } } })).toEqual({
      jobs: false,
      facts: false,
    });
    expect(later({ local: shown(Date.now() - 600_000, body) }).jobs).toEqual(body);
    expect(later({ local: shown(Date.now(), { page: 1 }) }).jobs).toEqual(body);
    expect(later({ local: shown(Date.now(), body, true) }).jobs).toEqual(body);
  });
});
