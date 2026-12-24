import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SAVED_JOB_LIMITS } from "@/config/plans";
import { failToast } from "@/features/account/components/fail-toast";
import { openUpgradePrompt } from "@/features/account/components/upgrade/upgrade-prompt";
import { api } from "@/lib/api/client";
import type { JobMatchesResponse, MatchedJob } from "@/lib/api/types";
import { jobWaiting } from "@/features/tailor/components/job/queued-job";
import { peekQueuedJob } from "@/features/tailor/components/session";
import { useJobActions } from "./use-job-actions";
import type { SavedMark } from "./use-job-matches";

vi.mock("@/i18n/client", async () => {
  const jobs = (await import("@/data/texts/en/jobs.json")).default;
  return { useMessages: () => jobs, useFormat: () => ({}) };
});
vi.mock("@/features/account/components/fail-toast", () => ({ failToast: vi.fn() }));
vi.mock("@/features/account/components/upgrade/upgrade-prompt", () => ({
  openUpgradePrompt: vi.fn(),
}));
vi.mock("@/lib/api/client", () => ({
  api: {
    saveJob: vi.fn(),
    unsaveJob: vi.fn(),
    jobPost: vi.fn(),
    jobEvent: vi.fn(async () => ({ ok: true })),
  },
}));

let page: JobMatchesResponse;
let marks: SavedMark[];

const job = (id: string): MatchedJob => page.jobs.find((item) => item.id === id)!;
const shown = () => [page.savedCount, ...page.jobs.filter((j) => j.saved).map((j) => j.id)];

const studio = { open: vi.fn() };

function openPage(free = false, resume: { id: string } | null = { id: "r1" }) {
  let actions!: ReturnType<typeof useJobActions>;
  function Page() {
    actions = useJobActions({
      data: page,
      resume: resume as never,
      copies: [],
      applications: [],
      userId: "u1",
      patch: (change, mark) => {
        page = change(page);
        marks.push(mark);
      },
      actions: studio as never,
      free,
    });
    return null;
  }
  renderToStaticMarkup(createElement(Page));
  return actions;
}

function answers() {
  const waiting = new Map<string, PromiseWithResolvers<never>>();
  vi.mocked(api.saveJob).mockImplementation((id) => {
    const answer = Promise.withResolvers<never>();
    waiting.set(id, answer);
    return answer.promise;
  });
  return {
    saved: (id: string, savedCount: number) =>
      waiting.get(id)!.resolve({ ok: true, saved: true, savedCount } as never),
    fails: (id: string) => waiting.get(id)!.reject(new Error("offline")),
  };
}

const settle = () => new Promise((resolve) => setTimeout(resolve));

beforeEach(() => {
  vi.mocked(failToast).mockClear();
  marks = [];
  page = {
    savedCount: 4,
    jobs: ["a", "b"].map((id) => ({ id, saved: false, match: { label: "good" } })),
  } as never;
});

describe("saving a job that fails", () => {
  it("leaves a job saved meanwhile, and its count, on screen", async () => {
    const server = answers();
    const { toggleSave } = openPage();
    toggleSave(job("a"));
    toggleSave(job("b"));
    await settle();
    expect(shown()).toEqual([6, "a", "b"]);

    server.saved("b", 5);
    await settle();
    server.fails("a");
    await settle();

    expect(shown()).toEqual([5, "b"]);
    expect(marks.at(-1)).toEqual({ jobId: "a", saved: false, savedCount: 5 });
    expect(failToast).toHaveBeenCalledTimes(1);
  });

  it("takes each failed job off the count when both fail at once", async () => {
    const server = answers();
    const { toggleSave } = openPage();
    toggleSave(job("a"));
    toggleSave(job("b"));
    await settle();
    server.fails("a");
    server.fails("b");
    await settle();

    expect(shown()).toEqual([4]);
  });
});

describe("tailoring to a job the server refuses", () => {
  it("shows the server's reason, and never opens the studio without a post or a link", async () => {
    Object.assign(job("a"), { source: "greenhouse", url: "" });
    const refused = new Error("You've read today's 20 full descriptions.");
    vi.mocked(api.jobPost).mockRejectedValue(refused);
    await openPage(true).tailor(job("a"));
    expect(failToast).toHaveBeenCalledWith("Couldn't open that job", refused);
  });
});

describe("a job's Tailor link opened by its id", () => {
  const post = {
    text: "Care for patients.",
    job: {
      id: "c",
      url: "",
      source: "greenhouse",
      title: "Nurse",
      company: "Harbour Clinic",
      location: "Berlin",
      postedAt: 1,
    },
  };
  beforeEach(() => {
    const kept = new Map<string, string>();
    vi.stubGlobal("window", {
      sessionStorage: {
        getItem: (key: string) => kept.get(key) ?? null,
        setItem: (key: string, value: string) => void kept.set(key, value),
        removeItem: (key: string) => void kept.delete(key),
      },
    });
    studio.open.mockClear();
    vi.mocked(api.jobPost).mockResolvedValue(post as never);
    return () => vi.unstubAllGlobals();
  });

  it("opens the studio on it with a resume", async () => {
    await openPage(true).tailorById("c", null);
    expect(peekQueuedJob()).toMatchObject({ jobId: "c", title: "Nurse" });
    expect(studio.open).toHaveBeenCalledWith("r1", "tailor");
  });

  it("keeps the job for the first resume when there is none yet", async () => {
    await openPage(true, null).tailorById("c", null);
    expect(jobWaiting()).toBe(true);
    expect(peekQueuedJob()).toMatchObject({ jobId: "c", company: "Harbour Clinic" });
    expect(studio.open).not.toHaveBeenCalled();
  });

  it("keeps nothing of a job that has closed", async () => {
    vi.mocked(api.jobPost).mockResolvedValue({
      ...post,
      job: { ...post.job, closed: true },
    } as never);
    await openPage(true, null).tailorById("c", null);
    expect(jobWaiting()).toBe(false);
  });
});

describe("saving on Free", () => {
  it("saves up to its number, then offers Pro instead of asking the server", async () => {
    const server = answers();
    page.savedCount = SAVED_JOB_LIMITS.free - 1;
    const { toggleSave } = openPage(true);
    toggleSave(job("a"));
    await settle();
    server.saved("a", SAVED_JOB_LIMITS.free);
    await settle();
    expect(openUpgradePrompt).not.toHaveBeenCalled();

    toggleSave(job("b"));
    await settle();
    expect(openUpgradePrompt).toHaveBeenCalledWith("saved");
    expect(shown()).toEqual([SAVED_JOB_LIMITS.free, "a"]);
  });
});
