import { describe, expect, it } from "vitest";
import { STUDIO_STEPS } from "@/features/resume/lib/store/resume-store";
import { studioTourEligible } from "./tours";

describe("studioTourEligible", () => {
  it("starts on the recruiter view right after an upload", () => {
    expect(studioTourEligible({ step: "review", hasResume: true, hasReport: true })).toBe(true);
  });

  it("starts in the editor for any open resume, uploaded or not", () => {
    expect(studioTourEligible({ step: "fix", hasResume: true, hasReport: true })).toBe(true);
    expect(studioTourEligible({ step: "fix", hasResume: true, hasReport: false })).toBe(true);
  });

  it("waits on the recruiter view when there is no upload report to show", () => {
    expect(studioTourEligible({ step: "review", hasResume: true, hasReport: false })).toBe(false);
  });

  it("never starts on upload, tailor or download", () => {
    for (const step of ["upload", "tailor", "download"] as const) {
      expect(studioTourEligible({ step, hasResume: true, hasReport: true })).toBe(false);
    }
  });

  it("never starts without an open resume", () => {
    for (const step of STUDIO_STEPS) {
      expect(studioTourEligible({ step, hasResume: false, hasReport: false })).toBe(false);
    }
  });
});
