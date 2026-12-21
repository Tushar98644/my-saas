import { existsSync } from "node:fs";
import { describe, expect, it, vi } from "vitest";

const { revalidatePath, revalidateTag } = vi.hoisted(() => ({
  revalidatePath: vi.fn(),
  revalidateTag: vi.fn(),
}));
vi.mock("next/cache", () => ({ revalidatePath, revalidateTag, unstable_cache: vi.fn() }));

import { dropJobsCache, JOBS_CACHE_TAG } from "./public-cache";

describe("dropping the jobs cache", () => {
  // Only the jobs tag: company pages refresh on their own timer, so a daily drop doesn't re-save them all.
  it("drops the jobs tag alone, stale-while-revalidate", () => {
    dropJobsCache();
    expect(revalidateTag.mock.calls).toEqual([[JOBS_CACHE_TAG, "max"]]);
  });

  it("renews the board's 4 finished pages, each a page that exists, and no company page", () => {
    revalidatePath.mockClear();
    dropJobsCache();
    expect(revalidatePath).toHaveBeenCalledTimes(4);
    for (const [page, type] of revalidatePath.mock.calls as [string, string][]) {
      expect(type).toBe("page");
      expect(existsSync(`src/app${page}/page.tsx`)).toBe(true);
      expect(page).not.toContain("/company");
    }
  });
});
