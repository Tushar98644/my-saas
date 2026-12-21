import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { companyQuery, fitAboutKey, fitQuery, jobQuery, payQuery, searchQuery } from "./queries";
import { savedIdsQuery } from "./job/use-saved";
import { savedJobsQuery } from "@/lib/queries/options";
import { EMPTY_QUERY } from "./types";

let client: QueryClient;
let asked: string[];
let answers: Record<string, unknown>;

beforeEach(() => {
  client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  asked = [];
  answers = {};
  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    const url = String(input);
    asked.push(url);
    const body = answers[url.split("?")[0]!];
    return body === undefined
      ? Response.json({ ok: false }, { status: 404 })
      : Response.json(typeof body === "function" ? body(url) : body);
  });
});
afterEach(() => {
  client.clear();
  vi.unstubAllGlobals();
});

describe("the board's questions", () => {
  it("are asked once for the same search, however its filters are ordered", async () => {
    answers["/api/board"] = { total: 3 };
    const search = (role: ("sales" | "design")[]) =>
      client.fetchQuery(searchQuery({ ...EMPTY_QUERY, role }, true, false));
    await Promise.all([search(["sales", "design"]), search(["design", "sales"])]);
    await search(["sales", "design"]);
    expect(asked).toHaveLength(1);
  });

  it("answer a misspelled search with the corrected one, and the words as typed when asked for", async () => {
    answers["/api/board"] = (url: string) =>
      url.includes("engineer") ? { total: 9 } : { total: 0, didYouMean: "engineer" };
    const query = { ...EMPTY_QUERY, q: "enginer" };
    expect(await client.fetchQuery(searchQuery(query, true, false))).toMatchObject({
      query: { q: "engineer" },
      data: { total: 9 },
      instead: "enginer",
    });
    expect(await client.fetchQuery(searchQuery(query, false, false))).toMatchObject({
      query: { q: "enginer" },
      data: { total: 0 },
      instead: null,
    });
  });

  it("tell a job or company that is gone from one that didn't load", async () => {
    expect(await client.fetchQuery(jobQuery("gone", false))).toBeNull();
    expect(await client.fetchQuery(companyQuery("gone"))).toBeNull();
    vi.stubGlobal("fetch", async () => Response.json({}, { status: 500 }));
    await expect(client.fetchQuery(jobQuery("down", false))).rejects.toMatchObject({ status: 500 });
    await expect(client.fetchQuery(companyQuery("down"))).rejects.toMatchObject({ status: 500 });
  });
});

describe("a quick change of mind", () => {
  // As the pages ask: an observer that moves on to the next question while the last one is still out.
  it("stops the search nobody waits for any more", async () => {
    const signals: (AbortSignal | null | undefined)[] = [];
    vi.stubGlobal("fetch", (_url: string, init?: RequestInit) => {
      signals.push(init?.signal);
      return new Promise(() => {});
    });
    const aborted = () => signals.splice(0).map((signal) => signal?.aborted);
    const nurse = { ...EMPTY_QUERY, q: "nurse" };

    const jobs = new QueryObserver(client, searchQuery(nurse, true, false));
    const leaveJobs = jobs.subscribe(() => {});
    jobs.setOptions(searchQuery({ ...nurse, pay: true }, true, false));
    await vi.waitFor(() => expect(signals).toHaveLength(2));
    expect(aborted()).toEqual([true, false]);
    leaveJobs();

    const pay = new QueryObserver(client, payQuery("nurse", "", false));
    const leavePay = pay.subscribe(() => {});
    pay.setOptions(payQuery("nurse", "london", false));
    await vi.waitFor(() => expect(signals).toHaveLength(2));
    expect(aborted()).toEqual([true, false]);
    leavePay();
  });
});

describe("a person's own answers", () => {
  it("say whether there is a resume, for that person only", async () => {
    answers["/api/board/fit"] = { hasResume: false, locked: true, fits: [] };
    await client.fetchQuery(fitQuery("ada", "1,2"));
    expect(client.getQueryData(fitAboutKey("ada"))).toEqual({ hasResume: false, locked: true });
    expect(client.getQueryData(fitAboutKey("grace"))).toBeUndefined();
  });

  it("read the saved jobs once, for the bookmarks and the list", async () => {
    answers["/api/jobs/saved"] = { ok: true, jobs: [{ id: "a" }, { id: "b" }] };
    const [ids, list] = await Promise.all([
      client.fetchQuery(savedIdsQuery("ada")),
      client.fetchQuery(savedJobsQuery("ada")),
    ]);
    expect([...ids]).toEqual(["a", "b"]);
    expect(list).toHaveLength(2);
    expect(asked).toHaveLength(1);
  });
});
