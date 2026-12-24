"use client";

import type { QueryClient } from "@tanstack/react-query";
import { readJsonItem, removeItem, writeJsonItem } from "@/lib/browser-storage";
import type { JobMatchesResponse } from "@/features/jobs/lib/types";
import { FACTS_KEY, FIT_KEY, JOB_MATCHES, MATCHES_KEY as KEY } from "./keys";
import { JOB_MATCHES_STALE_MS } from "./options";

const KEPT_MS = 24 * 60 * 60_000;
const passed = new Set<string>();

type Remembered = {
  userId: string;
  queryKey: readonly unknown[];
  data: JobMatchesResponse;
  at: number;
};

function isRemembered(value: unknown): value is Remembered {
  const saved = value as Partial<Remembered> | null;
  return (
    typeof saved?.userId === "string" &&
    Array.isArray(saved.queryKey) &&
    saved.queryKey[0] === JOB_MATCHES[0] &&
    saved.queryKey[1] === saved.userId &&
    typeof saved.at === "number" &&
    typeof saved.data === "object" &&
    saved.data !== null &&
    Array.isArray(saved.data.jobs)
  );
}

export function rememberShownMatches(
  queryKey: readonly unknown[],
  data: JobMatchesResponse,
  at: number,
): void {
  const [, userId, body] = queryKey;
  const request = body as { view?: unknown; page?: unknown } | undefined;
  if (typeof userId !== "string" || request?.view !== "matches" || request.page !== 1) return;
  if (at <= 0) return;
  const jobs = data.jobs.filter((job) => !passed.has(job.id));
  if (jobs.length === 0) return removeItem(KEY);
  writeJsonItem(KEY, { userId, queryKey, data: { ...data, jobs }, at } satisfies Remembered);
}

export function forgetPassedMatch(jobId: string): void {
  passed.add(jobId);
  const saved = readJsonItem(KEY);
  if (isRemembered(saved)) rememberShownMatches(saved.queryKey, saved.data, saved.at);
}

// The last list this account saw on this device, for a first paint while the fresh one is on its way.
export function keptMatches(userId: string, now = Date.now()): JobMatchesResponse | null {
  const saved = readJsonItem(KEY);
  if (!isRemembered(saved) || saved.userId !== userId) return null;
  const age = now - saved.at;
  return age >= 0 && age < KEPT_MS ? saved.data : null;
}

export function recallMatches(client: QueryClient, userId: string, now = Date.now()): void {
  const saved = readJsonItem(KEY);
  if (!isRemembered(saved)) return;
  if (saved.userId !== userId) {
    forgetMatches();
    return;
  }
  const age = now - saved.at;
  if (age < 0 || age >= KEPT_MS) return;
  if (client.getQueryData(saved.queryKey) !== undefined) return;
  // Free's list is always asked for again: its owner may have Pro since, or a new day's jobs.
  const updatedAt = saved.data.locked ? Math.min(saved.at, now - JOB_MATCHES_STALE_MS) : saved.at;
  client.setQueryData(saved.queryKey, saved.data, { updatedAt });
}

export function forgetMatches(): void {
  removeItem(KEY);
  removeItem(FIT_KEY, "session");
  removeItem(FACTS_KEY, "session");
}
