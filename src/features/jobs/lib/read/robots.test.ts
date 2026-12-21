import { describe, expect, it } from "vitest";
import { robotsAllows } from "./robots";
import { WORKDAY_ROBOTS } from "../test-fixtures";

const API = "/wday/cxs/nvidia/NVIDIAExternalCareerSite/jobs";

describe("robotsAllows", () => {
  it("allows what a Workday tenant's file doesn't name", () => {
    expect(robotsAllows(WORKDAY_ROBOTS, "OttoResumeBot", API)).toBe(true);
    expect(robotsAllows(WORKDAY_ROBOTS, "OttoResumeBot", "/refreshFacet/x")).toBe(false);
    expect(robotsAllows("", "OttoResumeBot", API)).toBe(true);
  });

  it("follows our own group over the general one", () => {
    const file = "User-agent: *\nDisallow: /\n\nUser-agent: ottoresumebot\nAllow: /wday/\n";
    expect(robotsAllows(file, "OttoResumeBot", API)).toBe(true);
    expect(robotsAllows(file, "OttoResumeBot", "/other")).toBe(true);
    expect(robotsAllows(file, "SomeOtherBot", API)).toBe(false);
  });

  it("lets the longest rule win, Allow on a tie, with wildcards and an end anchor", () => {
    const file = [
      "User-agent: Googlebot",
      "User-agent: *",
      "Disallow: /wday/",
      "Allow: /wday/cxs/*/jobs$",
      "Disallow: /*.pdf$",
    ].join("\n");
    expect(robotsAllows(file, "OttoResumeBot", API)).toBe(true);
    expect(robotsAllows(file, "OttoResumeBot", `${API}/more`)).toBe(false);
    expect(robotsAllows(file, "OttoResumeBot", "/wday/cxs/nvidia/site/job/x")).toBe(false);
    expect(robotsAllows(file, "OttoResumeBot", "/files/a.pdf")).toBe(false);
    expect(robotsAllows("User-agent: *\nDisallow: /a\nAllow: /a\n", "OttoResumeBot", "/a")).toBe(
      true,
    );
  });

  it("reads stars in a row, an anchored end and a pattern of many stars at once", () => {
    const says = (rule: string, path: string) =>
      !robotsAllows(`User-agent: *\nDisallow: ${rule}\n`, "OttoResumeBot", path);
    expect(says("/a$", "/a")).toBe(true);
    expect(says("/a$", "/ab")).toBe(false);
    expect(says("/a**b", "/a-b-c")).toBe(true);
    expect(says("/a*$", "/a/b")).toBe(true);
    expect(says("/ab*b$", "/ab")).toBe(false);
    expect(says("*/jobs", "/en/jobs/1")).toBe(true);
    const started = performance.now();
    expect(says(`/${"*a".repeat(60)}*b`, `/${"a".repeat(2_000)}`)).toBe(false);
    expect(performance.now() - started).toBeLessThan(1_000);
  });

  it("ends a group at the next user-agent line after its rules", () => {
    const file = "User-agent: *\nDisallow: /wday/\nUser-agent: Bingbot\nAllow: /\n";
    expect(robotsAllows(file, "OttoResumeBot", API)).toBe(false);
  });
});
