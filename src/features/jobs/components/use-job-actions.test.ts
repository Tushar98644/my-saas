import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { failToast } from "@/features/account/components/fail-toast";
import { api } from "@/lib/api/client";
import type { JobMatchesResponse, MatchedJob } from "@/lib/api/types";
import { useJobActions } from "./use-job-actions";
import type { SavedMark } from "./use-job-matches";

vi.mock("@/i18n/client", async () => {
  const jobs = (await import("@/data/texts/en/jobs.json")).default;
  return { useMessages: () => jobs, useFormat: () => ({}) };
});
vi.mock("@/features/account/components/fail-toast", () => ({ failToast: vi.fn() }));
vi.mock("@/lib/api/client", () => ({
  api: { saveJob: vi.fn(), unsaveJob: vi.fn(), jobEvent: vi.fn(async () => ({ ok: true })) },
}));

let page: JobMatchesResponse;
let marks: SavedMark[];

const job = (id: string): MatchedJob => page.jobs.find((item) => item.id === id)!;
const shown = () => [page.savedCount, ...page.jobs.filter((j) => j.saved).map((j) => j.id)];

function openPage() {
  let actions!: ReturnType<typeof useJobActions>;
  function Page() {
    actions = useJobActions({
      data: page,
      resume: null,
      resumes: [],
      applications: [],
      userId: "u1",
      patch: (change, mark) => {
        page = change(page);
        marks.push(mark);
      },
      actions: {} as never,
      free: false,
    });
    return null;
  }
  renderToStaticMarkup(createElement(Page));
  return actions;
}

// Settled by hand, so each test picks the order the answers land in.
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
