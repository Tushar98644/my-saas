import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { TailorResult } from "@/lib/ai/types";
import { emptyResume, type Resume } from "@/features/resume/lib/schema";
import { jobHref, nextJobsHref, rememberJobOrigin } from "./job-origin";
import { openingFor, showsFor } from "./opening";
import { EMPTY_DRAFT, queueJobForTailor, saveTailorSession, type SavedResult } from "./session";

const storage = new Map<string, string>();
beforeEach(() => {
  storage.clear();
  vi.stubGlobal("window", {
    addEventListener: () => {},
    sessionStorage: {
      getItem: (key: string) => storage.get(key) ?? null,
      setItem: (key: string, value: string) => void storage.set(key, value),
      removeItem: (key: string) => void storage.delete(key),
    },
  });
});
afterEach(() => vi.unstubAllGlobals());

const result = {
  job: { title: "", company: "" },
  requirements: [],
  keywords: [],
  askUser: [],
  bulletOrder: [],
  summary: "",
  notes: [],
} satisfies TailorResult;
const original: Resume = { ...emptyResume(1), id: "original" };
const first = { title: "Designer", company: "Canva", text: "The first post.", jobId: "job-1" };
const second = { title: "Engineer", company: "Figma", text: "The second post.", jobId: "job-2" };
const saved = (patch: Partial<SavedResult> = {}): SavedResult => ({
  id: "run-1",
  sourceId: original.id,
  job: first,
  result,
  ...patch,
});
const copyOf = (id: string, job: typeof first): Resume => ({
  ...emptyResume(2),
  id,
  tailor: {
    baseResumeId: original.id,
    jobTitle: job.title,
    company: job.company,
    keywords: [],
    createdAt: 2,
    jobText: job.text,
    jobId: job.jobId,
  },
});
const all = () => true;

describe("what the Tailor step opens on", () => {
  it("opens a job handed over without the last job's result", () => {
    saveTailorSession(first, saved());
    queueJobForTailor({
      ...second,
      link: "",
      location: "",
      postedAt: null,
      readLink: false,
    });
    const { queued, draft, last } = openingFor(original, original, all);
    expect(queued?.jobId).toBe("job-2");
    expect(draft).toMatchObject({ title: "Engineer", company: "Figma", jobId: "job-2" });
    expect(showsFor(last?.job ?? null, draft)).toBe(false);
  });

  it("opens the original clean once a job's copy is made, and as left until then", () => {
    saveTailorSession(first, saved());
    expect(openingFor(original, original, all).draft).toEqual(first);
    saveTailorSession(first, saved({ copyId: "copy-1" }));
    expect(openingFor(original, original, all).draft).toEqual(EMPTY_DRAFT);
    // The copy was deleted: the result is worth having again.
    expect(openingFor(original, original, () => false).draft).toEqual(first);
  });

  it("opens a copy on its own job, with a result only when it's that job's", () => {
    saveTailorSession(second, saved({ copyId: "copy-1" }));
    const own = openingFor(copyOf("copy-1", first), original, all);
    expect(own.draft).toEqual(first);
    expect(showsFor(own.last?.job ?? null, own.draft)).toBe(true);
    const other = openingFor(copyOf("copy-2", second), original, all);
    expect(other.draft).toMatchObject(second);
    expect(showsFor(other.last?.job ?? null, other.draft)).toBe(false);
  });

  it("never shows a result beside another post, or the same words of another job", () => {
    expect(showsFor(first, first)).toBe(true);
    expect(showsFor(first, { ...first, text: "The first post. " })).toBe(true);
    expect(showsFor(first, { ...first, text: "Changed." })).toBe(false);
    expect(showsFor(first, { ...first, jobId: "job-9" })).toBe(false);
    expect(showsFor(EMPTY_DRAFT, EMPTY_DRAFT)).toBe(false);
    expect(showsFor(null, first)).toBe(false);
  });
});

describe("the way back to a job", () => {
  it("goes to the page the job was tailored from, else to the board", () => {
    expect(jobHref("job-1")).toBe("/?job=job-1");
    expect(nextJobsHref("job-1")).toBe("/");
    rememberJobOrigin("job-1", "matches");
    expect(jobHref("job-1")).toBe("/dashboard/jobs?job=job-1");
    expect(nextJobsHref("job-1")).toBe("/dashboard/jobs");
    rememberJobOrigin("job-1", "applications");
    expect(jobHref("job-1")).toBe("/dashboard/applications");
    rememberJobOrigin("job-1", null);
    expect(jobHref("job-1")).toBe("/?job=job-1");
  });
});
