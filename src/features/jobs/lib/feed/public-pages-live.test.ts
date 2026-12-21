import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { forgetLivePages } from "@/features/jobs/lib/files/company-pages";
import { encodeJson } from "./company-page-files";
import { loadCompanies, loadHiringReport, loadStartupHub } from "./public-pages-load";

const row = (slug: string) => ({ slug, name: slug, yc: null, n: 9 });
const PAGES = {
  slices: {
    '{"kind":"all"}': {
      builtAt: 1,
      companies: [row("up"), row("down")],
      jobs: [{ companySlug: "up" }, { companySlug: "down" }],
    },
  },
  report: { builtAt: 1, companies: [row("down")] },
  companies: { builtAt: 1, companies: [row("up"), row("down")] },
};
let live: Buffer | null = null;
vi.mock("./public-cache", () => ({ cachedForDay: (_: string, load: unknown) => load }));
vi.mock("@/features/jobs/lib/files/read", () => ({
  jobRun: async () => ({ version: "test" }),
  privateFile: async () => Buffer.from("pages"),
  readPagesFile: () => PAGES,
  privateObject: async () => live,
}));

describe("companies whose page is not up", () => {
  beforeEach(() => {
    vi.stubEnv("JOBS_FROM_FILES", "1");
    forgetLivePages();
  });
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("are not listed for search engines, and are linked to the board's view elsewhere", async () => {
    live = encodeJson(["up"]);
    expect((await loadCompanies())?.companies).toEqual([row("up")]);
    const hub = await loadStartupHub();
    expect(hub?.companies).toEqual([row("up"), { ...row("down"), view: true }]);
    expect(hub?.jobs.map((job) => job.companySlug)).toEqual(["up", ""]);
    expect((await loadHiringReport())?.companies).toEqual([{ ...row("down"), view: true }]);
  });

  it("count as up until the first list is written", async () => {
    live = null;
    expect((await loadCompanies())?.companies).toHaveLength(2);
    expect((await loadStartupHub())?.companies).toEqual([row("up"), row("down")]);
  });
});
