import { afterEach, describe, expect, it, vi } from "vitest";

const reads = vi.hoisted(() => ({
  boardPage: vi.fn(),
  boardCompanies: vi.fn(),
  salariesPage: vi.fn(),
  boardPlaces: vi.fn(),
}));
vi.mock("@/db/client", () => ({ getDb: async () => ({}) }));
vi.mock("./board", () => ({ boardPage: reads.boardPage }));
vi.mock("./companies", () => ({ boardCompanies: reads.boardCompanies }));
vi.mock("./places", () => ({ boardPlaces: reads.boardPlaces }));
vi.mock("./salaries", () => ({ salariesPage: reads.salariesPage }));
vi.mock("@/features/jobs/lib/companies/public-cache", () => ({
  cachedForRun: (_name: string, load: () => unknown) => load,
  cachedWithLogos: (_name: string, load: () => unknown) => load,
}));

import { firstCompanies, firstJobs, firstPlaces, firstSalaries } from "./first-jobs";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetAllMocks();
});

describe.each([
  ["the newest jobs", firstJobs, reads.boardPage, { q: "", where: "", page: 1 }],
  ["the largest companies", firstCompanies, reads.boardCompanies, { page: 1, sort: "jobs" }],
  ["all jobs' pay", firstSalaries, reads.salariesPage, { q: "", where: "" }],
  ["where all the jobs are", firstPlaces, reads.boardPlaces, { q: "" }],
])("%s, in the page's own HTML", (_name, first, read, query) => {
  it("answer the plain page's question", async () => {
    read.mockResolvedValue({ total: 3 });
    expect(await first()).toEqual({ total: 3 });
    expect(read.mock.calls[0]?.[1]).toMatchObject(query);
  });

  it("throw when the read fails, so the last good page stays", async () => {
    read.mockRejectedValue(new Error("down"));
    await expect(first()).rejects.toThrow();
  });

  it("are missing in a build with no database, which still finishes", async () => {
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    read.mockRejectedValue(new Error("down"));
    expect(await first()).toBeNull();
  });
});
