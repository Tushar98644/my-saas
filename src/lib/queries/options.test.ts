import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { afterEach, describe, expect, it, vi } from "vitest";
import {
  APPLICATIONS_STALE_MS,
  applicationThreadQuery,
  extensionConnectionQuery,
  savedJobsQuery,
  workProfileQuery,
  writingsQuery,
} from "./options";

const FIVE_MINUTES = 5 * 60_000;

afterEach(() => vi.unstubAllGlobals());

describe("how long each account list stays fresh", () => {
  it("is 5 minutes for every list, since the tab's own changes patch or drop the cache", () => {
    expect(APPLICATIONS_STALE_MS).toBe(FIVE_MINUTES);
    for (const options of [savedJobsQuery("ada"), writingsQuery("ada"), workProfileQuery("ada")]) {
      expect(options.staleTime).toBe(FIVE_MINUTES);
    }
  });
});

describe("an application's page and the extension's card", () => {
  const answerWith = (body: object) => {
    const fetchMock = vi.fn<typeof fetch>(() =>
      Promise.resolve(Response.json({ ok: true, ...body })),
    );
    vi.stubGlobal("fetch", fetchMock);
    return fetchMock;
  };

  it("ask for the application again on every visit", async () => {
    const fetchMock = answerWith({ thread: { application: { id: "a1" } } });
    const client = new QueryClient();
    const options = applicationThreadQuery("ada", "a1");
    expect(await client.fetchQuery(options)).toEqual({ application: { id: "a1" } });
    await client.fetchQuery(options);
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual([
      "/api/applications/a1",
      "/api/applications/a1",
    ]);
  });

  it("share one answer about the extension, and keep each account's apart", async () => {
    const fetchMock = answerWith({ connection: null });
    const client = new QueryClient();
    expect(await client.fetchQuery(extensionConnectionQuery("ada"))).toBeNull();
    await client.fetchQuery(extensionConnectionQuery("ada"));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    await client.fetchQuery(extensionConnectionQuery("grace"));
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("drop the request when the page is left before the answer", () => {
    const signals: (AbortSignal | null | undefined)[] = [];
    vi.stubGlobal("fetch", (_url: string, init?: RequestInit) => {
      signals.push(init?.signal);
      return new Promise<Response>(() => undefined);
    });
    const client = new QueryClient();
    const leaveThread = new QueryObserver(client, applicationThreadQuery("ada", "a1")).subscribe(
      () => undefined,
    );
    const leaveCard = new QueryObserver(client, extensionConnectionQuery("ada")).subscribe(
      () => undefined,
    );
    expect(signals.map((signal) => signal?.aborted)).toEqual([false, false]);
    leaveThread();
    leaveCard();
    expect(signals.map((signal) => signal?.aborted)).toEqual([true, true]);
  });
});
