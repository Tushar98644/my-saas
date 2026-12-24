import { afterEach, expect, it, vi } from "vitest";
import { encodeJson } from "@/features/jobs/lib/companies/company-page-files";
import { LISTS_MANIFEST, openLists } from "./job-lists";
import { hasJobList } from "./open-list";
import { privateObject } from "./read";

vi.mock("./read", async (real) => ({ ...(await real<object>()), privateObject: vi.fn() }));
afterEach(() => vi.unstubAllEnvs());

it("knows the lists people can open, as the job lists say it", async () => {
  vi.stubEnv("JOBS_FROM_FILES", "1");
  const manifest = encodeJson({ assets: [], pages: { "in/berlin": "abc 20446", chef: "moved" } });
  vi.mocked(privateObject).mockImplementation(async (key) =>
    key === LISTS_MANIFEST ? manifest : null,
  );
  expect(openLists(manifest)).toEqual(["in/berlin"]);
  expect(await hasJobList("in/berlin")).toBe(true);
  for (const page of ["chef", "in/paris", "constructor"])
    expect(await hasJobList(page)).toBe(false);
  vi.mocked(privateObject).mockRejectedValue(new Error("no answer"));
  expect(await hasJobList("in/berlin")).toBe(false);
});
