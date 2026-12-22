import { describe, expect, it } from "vitest";
import { FREE_JOB_MATCHES } from "@/config/plans";
import { freeMatchesLeft } from "./free-matches";

const NOW = Date.UTC(2026, 11, 22, 12);
const HOUR = 60 * 60 * 1_000;
const pass = (jobId: string, at = NOW - HOUR) => ({ jobId, reason: null, at });

describe("freeMatchesLeft", () => {
  it("counts each job passed today once, however often it was passed", () => {
    const passes = [pass("a"), pass("a", NOW - 2 * HOUR), pass("b"), pass("c", NOW - 48 * HOUR)];
    expect(freeMatchesLeft(passes, "UTC", NOW)).toEqual({
      left: FREE_JOB_MATCHES - 2,
      passedToday: 2,
    });
  });
});
