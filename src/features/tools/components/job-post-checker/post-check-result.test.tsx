import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { formatFor } from "@/i18n/intl";
import dePages from "@/i18n/messages/de/pages.json";
import en from "@/i18n/messages/en/job-post-checker";
import type { JobPostCheckResponse, PostCheck } from "@/features/jobs/lib/feed/post-check-types";
import { checkBody, failureOf } from "./job-post-checker-tool";
import { PostCheckResult, type PostCheckerWords } from "./post-check-result";

const de = dePages.jobPostChecker;

const FULL: PostCheck = {
  family: "engineering",
  level: "mid",
  similar: 412,
  years: {
    naming: 62,
    median: 3,
    buckets: { upToOne: 41, two: 18, threeToFour: 26, fivePlus: 15 },
    atLeastAsked: 15,
  },
  skills: [
    { name: "Python", share: 64, named: false },
    { name: "SQL", share: 51, named: true },
  ],
};

function html(
  check: PostCheck | null,
  asked: number | null = 5,
  words: PostCheckerWords = en,
  locale: "en" | "de" = "en",
) {
  const response: JobPostCheckResponse = {
    ok: true,
    read: { family: "engineering", level: "mid", asked, skills: 3 },
    check,
  };
  return renderToStaticMarkup(
    <PostCheckResult response={response} words={words} days={90} format={formatFor(locale)} />,
  );
}

describe("PostCheckResult", () => {
  it("shows the asks against similar posts, and the common skills the post leaves out", () => {
    const page = html(FULL);
    expect(page).toContain("412 similar open posts");
    expect(page).toContain("Your post asks for at least 5 years of experience.");
    expect(page).toContain("15% of similar posts ask for as many years or more.");
    expect(page).toContain("Among those, the median ask is 3 years.");
    expect(page).toContain("5 years or more");
    expect(page).toContain("Not in your post");
    expect(page).toContain("Python, in 64% of posts");
    expect(page).toContain("Also in your post");
    expect(page).toContain("From open posts Otto read in the last 90 days.");
  });

  it("says when the post names no years and every common skill", () => {
    const page = html({ ...FULL, skills: [{ name: "SQL", share: 51, named: true }] }, null);
    expect(page).toContain("name a minimum number of years.");
    expect(page).not.toContain("as many years or more");
    expect(page).toContain("Your post names every common skill here.");
  });

  it("shows no numbers below the minimum sample", () => {
    const page = html({ ...FULL, similar: null, years: null, skills: [] });
    expect(page).toContain("Not enough similar posts");
    expect(page).toContain("Fewer than 30 open posts");
    expect(page).not.toMatch(/\d+\s*%/);
  });

  it("asks for a role family when none could be read", () => {
    expect(html(null)).toContain("Pick a role family above");
  });

  it("writes numbers and words in the page's language", () => {
    const page = html(FULL, 5, de as PostCheckerWords, "de");
    expect(page).toContain("412 ähnliche offene Anzeigen");
    expect(page).toMatch(/15\s%\sder ähnlichen Anzeigen/);
  });
});

describe("the check request", () => {
  it("sends a family or level only when one is picked", () => {
    expect(
      JSON.parse(checkBody({ title: " Designer ", post: "Figma", family: "", level: "" })),
    ).toEqual({ title: "Designer", post: "Figma" });
    expect(
      JSON.parse(checkBody({ title: "Designer", post: "", family: "design", level: "senior" })),
    ).toEqual({ title: "Designer", post: "", family: "design", level: "senior" });
  });

  it("tells a busy limit from a bad request and a failure", () => {
    expect(failureOf(429)).toBe("busy");
    expect(failureOf(400)).toBe("invalid");
    expect(failureOf(500)).toBe("failed");
  });
});
