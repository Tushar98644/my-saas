import { afterEach, describe, expect, it, vi } from "vitest";

const boardPage = vi.hoisted(() => vi.fn());
const boardCompanies = vi.hoisted(() => vi.fn());
vi.mock("@/db/client", () => ({ getDb: async () => ({}) }));
vi.mock("./board", () => ({ boardPage }));
vi.mock("./companies", () => ({ boardCompanies }));
vi.mock("@/lib/job-feed/public-cache", () => ({
  cachedForDay: (_name: string, load: () => unknown) => load,
}));

import { firstCompanies, firstJobs } from "./first-jobs";

afterEach(() => {
  vi.unstubAllEnvs();
  boardPage.mockReset();
  boardCompanies.mockReset();
});

describe("the home page's first jobs", () => {
  it("are the plain board's first page", async () => {
    boardPage.mockResolvedValue({ total: 3 });
    expect(await firstJobs()).toEqual({ total: 3 });
    expect(boardPage.mock.calls[0]?.[1]).toMatchObject({ q: "", where: "", page: 1 });
  });

  it("throw when the read fails, so the last good page stays", async () => {
    boardPage.mockRejectedValue(new Error("down"));
    await expect(firstJobs()).rejects.toThrow();
  });

  it("are missing in a build with no database, which still finishes", async () => {
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    boardPage.mockRejectedValue(new Error("down"));
    expect(await firstJobs()).toBeNull();
  });
});

describe("the companies page's first companies", () => {
  it("are the plain list's first page, kept when a read fails, and missing in a build with no database", async () => {
    boardCompanies.mockResolvedValue({ total: 2 });
    expect(await firstCompanies()).toEqual({ total: 2 });
    expect(boardCompanies.mock.calls[0]?.[1]).toMatchObject({ page: 1, sort: "jobs" });
    boardCompanies.mockRejectedValue(new Error("down"));
    await expect(firstCompanies()).rejects.toThrow();
    vi.stubEnv("NEXT_PHASE", "phase-production-build");
    expect(await firstCompanies()).toBeNull();
  });
});
