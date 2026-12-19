import { describe, expect, it } from "vitest";
import { upgradeHref } from "@/components/site/routes";
import { loginHeading, loginVariant } from "./login-heading";

const heading = (next: string | null | undefined, trial: boolean) =>
  loginHeading(loginVariant(next), trial);

describe("loginHeading", () => {
  it("names the page the visitor was heading to", () => {
    expect(heading("/dashboard/jobs", true)).toBe("Sign in to see your job matches");
    expect(heading("/dashboard/jobs?resume=abc", true)).toBe("Sign in to see your job matches");
  });

  it("says trial only for the plan and period the trial is on, and only while it's offered", () => {
    expect(heading(upgradeHref("pro", "month"), true)).toBe("Sign in to start your trial");
    expect(heading("/dashboard/account?upgrade=1", true)).toBe("Sign in to start your trial");
    expect(heading(upgradeHref("pro", "3month"), true)).toBe("Sign in to upgrade");
    expect(heading(upgradeHref("pro", "month"), false)).toBe("Sign in to upgrade");
  });

  it("says upgrade for someone who pressed Get Pro on the board or the Pricing page", () => {
    expect(heading("/pricing?pro=3month", false)).toBe("Sign in to upgrade");
    expect(heading("/?q=nurse&job=abc&pro=2week", true)).toBe("Sign in to upgrade");
  });

  it("stays plain for anything else, or for a next it wouldn't follow", () => {
    for (const next of [null, undefined, "", "/dashboard", "/studio", "/dashboard/jobsearch"]) {
      expect(loginVariant(next)).toBeNull();
      expect(heading(next, true)).toBe("Sign in");
    }
    expect(heading("https://evil.example/dashboard/jobs", true)).toBe("Sign in");
    expect(heading("//evil.example/dashboard/jobs", true)).toBe("Sign in");
    expect(heading("https://evil.example/account?upgrade=1", true)).toBe("Sign in");
  });
});
