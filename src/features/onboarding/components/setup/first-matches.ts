"use client";

import { useSyncExternalStore } from "react";
import { browserStorage, readItem } from "@/lib/browser-storage";
import type { Resume } from "@/features/resume/lib/schema";
import { matchesSeenBefore } from "./matches-seen";

// Once the account's first resume of its own is saved, Jobs opens with its matches and asks
// only the place: "pending" until Jobs opens, "opened" while the place line shows, then "done".
export type FirstMatchesState = "pending" | "opened" | "done";

const keyOf = (userId: string) => `otto.first-matches.${userId}`;
const listeners = new Set<() => void>();
// Read once per page load, so the place line stays put after the matches mark themselves seen.
const visits = new Map<string, boolean>();
// Resumes read in while signed in: nothing else is under way, so the studio may leave at once.
const expected = new Set<string>();
let firstResumeId: string | null = null;

export function expectFirstMatches(resumeId: string): void {
  expected.add(resumeId);
}

// False after a sign-in asked for by an action (a fix, a tailor), which leaving would cut short.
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
  for (const listener of listeners) listener();
}

// A resume with no title and no skills (one started from scratch) has nothing to match yet.
// The skills list loads only here, so the studio and the sync don't carry it.
export async function hasMatchableContent(resume: Resume, now = Date.now()): Promise<boolean> {
  const { matchProfileOf } = await import("@/features/jobs/lib/feed/profile");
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

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  window.addEventListener("storage", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", listener);
  };
}

export function useFirstMatchesPending(userId: string | null): boolean {
  return useSyncExternalStore(
    subscribe,
    () => userId !== null && stateOf(userId) === "pending",
    () => false,
  );
}

// Jobs' first visit: sent here by a first resume, or this device has never shown the matches.
export function firstMatchesVisit(userId: string): boolean {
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

export function resetFirstMatchesForTests(): void {
  visits.clear();
  expected.clear();
  firstResumeId = null;
}
