import { describe, expect, it } from "vitest";
import {
  keptOpening,
  lockJob,
  lockJobs,
  NO_POST,
  OPENING_CHARS,
  openingLines,
  openingOf,
  seesFullJobs,
} from "./paywall";

const JOB = {
  id: "j1",
  url: "https://boards.greenhouse.io/acme/jobs/1",
  source: "greenhouse" as const,
};

describe("the jobs paywall", () => {
  it("lets only a paid plan see full jobs", () => {
    expect(seesFullJobs(null)).toBe(false);
    expect(seesFullJobs({ plan: "free" })).toBe(false);
    expect(seesFullJobs({ plan: "pro" })).toBe(true);
  });

  it("empties a job's link, except Remote OK's, whose terms ask for a followed link back", () => {
    expect(lockJob(JOB)).toEqual({ ...JOB, url: "" });
    const remote = {
      ...JOB,
      url: "https://remoteok.com/remote-jobs/1",
      source: "remoteok" as const,
    };
    expect(lockJob(remote)).toBe(remote);
    expect(lockJob({ url: "https://x.example/1" })).toEqual({ url: "" });
    expect(lockJobs([JOB, remote]).map((job) => job.url)).toEqual(["", remote.url]);
  });

  it("shows the first lines of a post without Pro, and says there is more", () => {
    const post = `About the role\n\n${"We build calm software for nurses. ".repeat(30)}\n\nApply by Friday.`;
    const { text, cut } = openingLines(post);
    expect(cut).toBe(true);
    expect(text.startsWith("We build calm software")).toBe(true);
    expect(text.length).toBeLessThanOrEqual(OPENING_CHARS + 1);
    expect(text).toMatch(/\w…$/);
    expect(text).not.toContain("Apply by Friday");
  });

  it("joins short lines, cuts at a word, and never loses a short post", () => {
    expect(openingLines(" Short post. ")).toEqual({ text: "Short post.", cut: false });
    expect(openingLines("• Drive the van.\n• Load it.")).toEqual({
      text: "Drive the van. Load it.",
      cut: false,
    });
    // Only titles: the first of them is still something to read.
    expect(openingLines("Driver\nFull-time")).toEqual({ text: "Driver Full-time", cut: false });
    expect(openingLines("")).toEqual({ text: "", cut: false });
    expect(openingLines("x".repeat(2_000)).text).toBe(`${"x".repeat(OPENING_CHARS)}…`);
    // Half an emoji is no letter.
    const almost = "x".repeat(OPENING_CHARS - 1);
    expect(openingLines(`${almost}😀${almost}`).text).toBe(`${almost}…`);
  });

  it("keeps with a job those lines and no more, and nothing of a text that isn't a post", () => {
    const short = "Our bakery needs flour, bread and care. You bake them.";
    const long = `About us\n${"We bake cookies all night long. ".repeat(20)}Past the first lines.`;
    for (const post of [short, long, "Titles\nCare for the garden."]) {
      const { text, cut } = openingLines(post);
      expect(openingOf(keptOpening(post))).toEqual([text, cut]);
    }
    // All the source's list gives of a longer post.
    expect(openingOf(keptOpening(short, true))).toEqual([short, true]);
    expect(openingOf(NO_POST)).toEqual(["", false]);
    for (const post of ["", "What you'll do\nWhat you need"])
      expect([post, openingOf(keptOpening(post))]).toEqual([post, undefined]);
  });
});
