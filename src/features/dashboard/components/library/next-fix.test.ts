import { describe, expect, it } from "vitest";
import type { RecruiterReport } from "@/features/resume/lib/checks/types";
import type { ResumeLint } from "@/features/resume/lib/lint/types";
import { EN, FORMAT_EN } from "../messages-testing";
import { nextFix } from "./next-fix";

const report = (fail: number, warn: number) =>
  ({ counts: { pass: 9, warn, fail } }) as unknown as RecruiterReport;
const lint = (bullets: number, withIssues: number) =>
  ({ totals: { bullets, withIssues }, byBullet: {} }) as unknown as ResumeLint;
const fix = (r: RecruiterReport | undefined, l: ResumeLint, blank = false) =>
  nextFix({ blank, report: r, lint: l }, EN.dashboard, FORMAT_EN);

describe("nextFix", () => {
  it("leads with a problem in the file, then weak lines, then the file's warnings", () => {
    expect(fix(report(2, 1), lint(10, 4))).toEqual({
      tone: "fix",
      label: "2 file problems",
      cta: { label: "See what to fix", to: "file" },
    });
    expect(fix(report(0, 1), lint(10, 4))).toMatchObject({
      tone: "check",
      label: "4 lines to improve",
      cta: { to: "line" },
    });
    expect(fix(report(0, 1), lint(10, 0))).toMatchObject({
      label: "1 file warning",
      cta: { to: "file" },
    });
  });

  it("has no button when there's nothing to fix, and sends an empty page to its editor", () => {
    expect(fix(report(0, 0), lint(10, 0))).toEqual({
      tone: "good",
      label: "Nothing to fix right now",
    });
    expect(fix(undefined, lint(0, 0), true)).toMatchObject({ tone: "empty", cta: { to: "page" } });
  });
});
