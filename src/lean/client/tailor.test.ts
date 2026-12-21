import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/features/account/components/next-path";
import { arrivedFromApp, JOB_PARAM, jobLinkParam } from "@/features/tailor/components/job-links";
import { jobLinkParam as matchJobParam } from "@/features/match-check/components/inputs";
import { JOB_MATCH_PARAM } from "@/content/paths";
import { matchHref, tailorHref } from "./a";

const ORIGIN = "https://ottosensei.com";
const JOB = "https://boards.greenhouse.io/acme/jobs/123?gh_src=ab&x=1#apply";

describe("a company page's tailor button (tailorHref)", () => {
  it("sends a signed-in visitor straight to the studio with the job", () => {
    const href = tailorHref(JOB, true, "/es/login");
    const url = new URL(href, ORIGIN);
    expect(url.pathname).toBe("/studio");
    expect(jobLinkParam(url.searchParams.get(JOB_PARAM))).toBe(new URL(JOB).href);
  });

  it("sends a signed-out visitor to this language's sign-in, whose ?next= opens the studio's Tailor with the job", () => {
    const login = new URL(tailorHref(JOB, false, "/es/login"), ORIGIN);
    expect(login.pathname).toBe("/es/login");
    const next = login.searchParams.get("next");
    // The sign-in page keeps the whole address (src/app/auth/callback/route.ts, login-form.tsx).
    expect(safeNextPath(next, "")).toBe(next);
    const studio = new URL(next!, ORIGIN);
    expect(studio.pathname).toBe("/studio");
    const param = studio.searchParams.get(JOB_PARAM)!;
    expect(jobLinkParam(param)).toBe(new URL(JOB).href);
    // After sign-in the job is read and waits for a press (job-link-param.tsx), so a crafted link spends nothing.
    expect(arrivedFromApp({ here: studio.href, loaded: login.href, referrer: "", param })).toBe(
      false,
    );
    expect(new URL(tailorHref(JOB, false), ORIGIN).pathname).toBe("/login");
  });
});

describe("a company page's See your match link (matchHref)", () => {
  it("opens this language's free match check with the post read in, signed out", () => {
    const url = new URL(matchHref(JOB, "/de/job-match"), ORIGIN);
    expect(url.pathname).toBe("/de/job-match");
    // What job-match-tool.tsx reads on arrival.
    expect(matchJobParam(url.searchParams.get(JOB_MATCH_PARAM))).toBe(new URL(JOB).href);
  });
});
