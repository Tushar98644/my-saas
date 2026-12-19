import { describe, expect, it } from "vitest";
import { EXCERPT_CHARS, excerpt, guestPost, lockJob, lockJobs, seesFullJobs } from "./paywall";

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

  it("gives a visitor the whole post where its source allows that, and its opening elsewhere", () => {
    const post = `${"a".repeat(300)}\n\n${"b".repeat(900)}`;
    expect(guestPost("greenhouse", post)).toEqual({ text: post, cut: false });
    expect(guestPost("workday", post)).toEqual({ text: excerpt(post), cut: true });
    expect(guestPost("workday", " Short post. ")).toEqual({ text: "Short post.", cut: false });
  });

  it("keeps a short text whole and cuts a long one at a paragraph, a sentence or a word", () => {
    expect(excerpt("  Short post.  ")).toBe("Short post.");
    const para = `${"a".repeat(300)}\n\n${"b".repeat(400)}`;
    expect(excerpt(para)).toBe(`${"a".repeat(300)}\n\n…`);
    const sentences = `${"Word ".repeat(70).trim()}. ${"More words ".repeat(60)}`;
    const cut = excerpt(sentences);
    expect(cut.endsWith(". …")).toBe(true);
    expect(cut.length).toBeLessThanOrEqual(EXCERPT_CHARS + 2);
    const words = "word ".repeat(400);
    expect(excerpt(words).endsWith("word…")).toBe(true);
    expect(excerpt("x".repeat(2_000))).toBe(`${"x".repeat(EXCERPT_CHARS)}…`);
  });
});
