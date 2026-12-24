"use client";

import { useSyncExternalStore } from "react";
import { browserStorage, readItem } from "@/lib/browser-storage";
import { createListeners } from "@/lib/listeners";
import type { Resume } from "@/features/resume/lib/schema";
import { matchesSeenBefore } from "./matches-seen";

type FirstMatchesState = "pending" | "opened" | "done";

const keyOf = (userId: string) => `otto.first-matches.${userId}`;
const { notify, subscribe } = createListeners({ storage: true });
const visits = new Map<string, boolean>();
const expected = new Set<string>();
let firstResumeId: string | null = null;

export function expectFirstMatches(resumeId: string): void {
  expected.add(resumeId);
}

export function firstMatchesCanOpenNow(): boolean {
  return firstResumeId !== null && expected.has(firstResumeId);
}

function stateOf(userId: string): FirstMatchesState | null {
  const value = readItem(keyOf(userId));
  return value === "pending" || value === "opened" || value === "done" ? value : null;
}

function write(userId: string, state: FirstMatchesState): void {
  try {
    browserStorage()?.setItem(keyOf(userId), state);
  } catch {
    return;
  }
  notify();
}

async function hasMatchableContent(resume: Resume, now = Date.now()): Promise<boolean> {
  const { matchProfileOf } = await import("@/features/jobs/lib/match/profile");
  const profile = matchProfileOf(resume, now);
  return profile.titles.length > 0 || profile.skills.length > 0;
}

export async function noteFirstResume(userId: string, resume: Resume): Promise<void> {
  if (stateOf(userId) !== null || matchesSeenBefore(userId)) return;
  if (!(await hasMatchableContent(resume))) return;
  if (stateOf(userId) !== null) return;
  firstResumeId = resume.id;
  visits.delete(userId);
  write(userId, "pending");
}

export function markFirstMatchesOpened(userId: string): void {
  if (stateOf(userId) === "pending") write(userId, "opened");
}

export function finishFirstMatches(userId: string): void {
  visits.set(userId, false);
  write(userId, "done");
}

export function useFirstMatchesPending(userId: string | null): boolean {
  return useSyncExternalStore(
    subscribe,
    () => userId !== null && stateOf(userId) === "pending",
    () => false,
  );
}

function firstMatchesVisit(userId: string): boolean {
  const known = visits.get(userId);
  if (known !== undefined) return known;
  const state = stateOf(userId);
  const visit =
    state === "pending" || state === "opened" || (state === null && !matchesSeenBefore(userId));
  visits.set(userId, visit);
  return visit;
}

export function useFirstMatchesVisit(userId: string | null): boolean {
  return useSyncExternalStore(
    subscribe,
    () => userId !== null && firstMatchesVisit(userId),
    () => false,
  );
}
