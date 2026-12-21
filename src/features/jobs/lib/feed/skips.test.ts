import { describe, expect, it } from "vitest";
import { hasSkips, NO_SKIPS, skipsJob } from "./events";

const SKIPS = {
  levels: ["senior" as const, "mid" as const],
  places: ["Austin, TX"],
  roles: [{ code: "41-3091.00", name: "Sales Representatives" }],
};
const OWN = { seniority: "mid" as const, occupation: "15-1252.00" };
const JOB = { seniority: "junior" as const, location: "Berlin", occupation: "15-1252.00" };

describe("what passes leave out", () => {
  it("leaves out a learned level, place or kind of role", () => {
    expect(skipsJob(SKIPS, { ...JOB, seniority: "senior" }, OWN)).toBe(true);
    expect(skipsJob(SKIPS, { ...JOB, location: "Austin, TX" }, OWN)).toBe(true);
    expect(skipsJob(SKIPS, { ...JOB, occupation: "41-3091.00" }, OWN)).toBe(true);
    expect(skipsJob(SKIPS, JOB, OWN)).toBe(false);
  });

  it("never leaves out the person's own level or the role they're looking for", () => {
    expect(skipsJob(SKIPS, { ...JOB, seniority: "mid" }, OWN)).toBe(false);
    const looking = { ...OWN, occupation: "41-3091.00" };
    expect(skipsJob(SKIPS, { ...JOB, occupation: "41-3091.00" }, looking)).toBe(false);
  });

  it("knows when there's nothing learned", () => {
    expect(hasSkips(NO_SKIPS)).toBe(false);
    expect(hasSkips(SKIPS)).toBe(true);
  });
});
