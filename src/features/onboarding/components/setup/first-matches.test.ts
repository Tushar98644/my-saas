import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createSampleResume } from "@/features/resume/lib/sample";
import { emptyResume } from "@/features/resume/lib/schema";
import {
  expectFirstMatches,
  finishFirstMatches,
  firstMatchesCanOpenNow,
  firstMatchesVisit,
  hasMatchableContent,
  markFirstMatchesOpened,
  noteFirstResume,
  resetFirstMatchesForTests,
} from "./first-matches";
import { markMatchesSeen } from "./matches-seen";

let stored: Map<string, string>;
const stateOf = (userId: string) => stored.get(`otto.first-matches.${userId}`) ?? null;

beforeEach(() => {
  stored = new Map();
  const localStorage = {
    getItem: (key: string) => stored.get(key) ?? null,
    setItem: (key: string, value: string) => void stored.set(key, value),
    removeItem: (key: string) => void stored.delete(key),
  };
  vi.stubGlobal("window", {
    localStorage,
    addEventListener: () => {},
    removeEventListener: () => {},
  });
  resetFirstMatchesForTests();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("first matches", () => {
  it("sends a first resume with titles or skills on to Jobs, once", async () => {
    await noteFirstResume("ada", createSampleResume(1_000));
    expect(stateOf("ada")).toBe("pending");
    expect(firstMatchesVisit("ada")).toBe(true);

    markFirstMatchesOpened("ada");
    expect(stateOf("ada")).toBe("opened");
    // A later first (all resumes deleted, then a new one) doesn't send it again.
    await noteFirstResume("ada", createSampleResume(2_000));
    expect(stateOf("ada")).toBe("opened");

    finishFirstMatches("ada");
    expect(stateOf("ada")).toBe("done");
    expect(firstMatchesVisit("ada")).toBe(false);
  });

  it("waits on a resume with nothing to match, and skips a device that has seen matches", async () => {
    expect(await hasMatchableContent(emptyResume())).toBe(false);
    await noteFirstResume("ada", emptyResume());
    expect(stateOf("ada")).toBeNull();

    markMatchesSeen("bo");
    await noteFirstResume("bo", createSampleResume(1_000));
    expect(stateOf("bo")).toBeNull();
    expect(firstMatchesVisit("bo")).toBe(false);
  });

  it("opens at once only for a resume read in while signed in, not after a sign-in an action asked for", async () => {
    const gated = createSampleResume(1_000);
    await noteFirstResume("ada", gated);
    expect(firstMatchesCanOpenNow()).toBe(false);

    resetFirstMatchesForTests();
    const uploaded = createSampleResume(2_000);
    expectFirstMatches(uploaded.id);
    await noteFirstResume("bo", uploaded);
    expect(firstMatchesCanOpenNow()).toBe(true);
  });

  it("counts a device that never showed matches as a first visit, and keeps the answer for the page", () => {
    expect(firstMatchesVisit("cy")).toBe(true);
    markMatchesSeen("cy");
    expect(firstMatchesVisit("cy")).toBe(true);
    resetFirstMatchesForTests();
    expect(firstMatchesVisit("cy")).toBe(false);
  });
});
