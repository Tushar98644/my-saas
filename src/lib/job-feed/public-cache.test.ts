import { describe, expect, it, vi } from "vitest";

const { revalidateTag } = vi.hoisted(() => ({ revalidateTag: vi.fn() }));
vi.mock("next/cache", () => ({ revalidateTag, unstable_cache: vi.fn() }));

import { dropJobsCache, JOBS_CACHE_TAG } from "./public-cache";

describe("dropping the jobs cache", () => {
  // Only the jobs tag: company pages refresh on their own timer, so a daily drop doesn't re-save them all.
  it("drops the jobs tag alone, stale-while-revalidate", () => {
    dropJobsCache();
    expect(revalidateTag.mock.calls).toEqual([[JOBS_CACHE_TAG, "max"]]);
  });
});
