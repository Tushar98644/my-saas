import { QueryClient } from "@tanstack/react-query";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import type { JobMatchesResponse } from "@/features/jobs/lib/types";
import { JOB_MATCHES, MATCHES_KEY } from "./keys";
import {
  forgetPassedMatch,
  keptMatches,
  recallMatches,
  rememberShownMatches,
} from "./matches-memory";
import { JOB_MATCHES_STALE_MS } from "./options";

const NOW = Date.UTC(2026, 11, 24, 9);
const HOUR = 3_600_000;
const KEY = [...JOB_MATCHES, "me", { view: "matches", page: 1 }];
const list = (ids: string[], locked = false) =>
  ({ jobs: ids.map((id) => ({ id })), locked }) as unknown as JobMatchesResponse;

let kept: Map<string, string>;
beforeEach(() => {
  kept = new Map();
  const localStorage = {
    getItem: (key: string) => kept.get(key) ?? null,
    setItem: (key: string, value: string) => void kept.set(key, value),
    removeItem: (key: string) => void kept.delete(key),
  };
  vi.stubGlobal("window", { localStorage, sessionStorage: localStorage });
});
afterEach(() => void vi.unstubAllGlobals());

function recalled(now: number) {
  const client = new QueryClient();
  recallMatches(client, "me", now);
  const data = client.getQueryData<JobMatchesResponse>(KEY);
  const at = client.getQueryState(KEY)?.dataUpdatedAt ?? 0;
  return { ids: data?.jobs.map(({ id }) => id), fresh: now - at < JOB_MATCHES_STALE_MS };
}

it("shows the last list for a day, asked for again once it isn't fresh", () => {
  rememberShownMatches(KEY, list(["a", "b"]), NOW);
  expect(recalled(NOW + 60_000)).toEqual({ ids: ["a", "b"], fresh: true });
  expect(recalled(NOW + 20 * HOUR)).toEqual({ ids: ["a", "b"], fresh: false });
  expect(recalled(NOW + 24 * HOUR).ids).toBeUndefined();
  recallMatches(new QueryClient(), "you", NOW);
  expect(kept.has(MATCHES_KEY)).toBe(false);
});

it("always asks again for Free's list", () => {
  rememberShownMatches(KEY, list(["a"], true), NOW);
  expect(recalled(NOW + 1_000)).toEqual({ ids: ["a"], fresh: false });
});

it("never brings back a job the person passed", () => {
  rememberShownMatches(KEY, list(["c", "d"]), NOW);
  forgetPassedMatch("c");
  expect(recalled(NOW).ids).toEqual(["d"]);
  rememberShownMatches(KEY, list(["c", "d"]), NOW);
  expect(recalled(NOW).ids).toEqual(["d"]);
  forgetPassedMatch("d");
  expect(kept.has(MATCHES_KEY)).toBe(false);
});

it("hands Home the last list of the same account for a day, and nobody else's", () => {
  rememberShownMatches(KEY, list(["a", "b"]), NOW);
  const ids = (userId: string, now: number) => keptMatches(userId, now)?.jobs.map(({ id }) => id);
  expect(ids("me", NOW + 20 * HOUR)).toEqual(["a", "b"]);
  expect(ids("me", NOW + 24 * HOUR)).toBeUndefined();
  expect(ids("you", NOW)).toBeUndefined();
  expect(kept.has(MATCHES_KEY)).toBe(true);
});
