import { describe, expect, it } from "vitest";
import { unsavedEntry, writeBody, type WriteJob } from "./write-save";

const JOB: WriteJob = {
  title: " Designer ",
  company: " Initech ",
  url: "https://jobs.example.com/1",
  applicationId: "1d2e3f40-5a6b-4c7d-8e9f-0a1b2c3d4e5f",
};
const RESUME = { id: "r1", title: "Amara Okafor" };
const LETTER = { text: "Dear team", warnings: ["Check it"], demo: false };

describe("what a written letter keeps", () => {
  it("keeps a letter with its job and application", () => {
    expect(writeBody(LETTER, JOB, RESUME)).toEqual({
      kind: "letter",
      resumeId: "r1",
      resumeTitle: "Amara Okafor",
      company: "Initech",
      role: "Designer",
      jobUrl: "https://jobs.example.com/1",
      text: "Dear team",
      warnings: ["Check it"],
      demo: false,
      applicationId: JOB.applicationId,
    });
  });

  it("drops a link that isn't one", () => {
    expect(writeBody(LETTER, { ...JOB, url: "not a link" }, RESUME).jobUrl).toBe("");
  });

  it("lists a letter the server didn't keep", () => {
    const letter = unsavedEntry(writeBody(LETTER, JOB, RESUME), 42);
    expect(letter).toMatchObject({ kind: "letter", writingId: null, copyId: null, createdAt: 42 });
    expect(letter.key).toMatch(/^new:/);
  });
});
