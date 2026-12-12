import { existsSync } from "node:fs";
import { join } from "node:path";
import { getImplicitTags } from "next/dist/server/lib/implicit-tags";
import { describe, expect, it, vi } from "vitest";

const { revalidateTag } = vi.hoisted(() => ({ revalidateTag: vi.fn() }));
vi.mock("next/cache", () => ({ revalidateTag, unstable_cache: vi.fn() }));

import { COMPANY_PAGE_TAG, dropJobsCache, JOBS_CACHE_TAG } from "./public-cache";

describe("dropping the jobs cache", () => {
  it("drops the jobs tag and every company page, both stale-while-revalidate", () => {
    dropJobsCache();
    expect(revalidateTag).toHaveBeenCalledWith(JOBS_CACHE_TAG, "max");
    expect(revalidateTag).toHaveBeenCalledWith(COMPANY_PAGE_TAG, "max");
  });

  it("names the company page route that exists, as Next tags its pages", async () => {
    const page = "/[lang]/(marketing)/companies/[slug]/page";
    expect((await getImplicitTags(page, "/en/companies/acme", null)).tags).toContain(
      COMPANY_PAGE_TAG,
    );
    const route = COMPANY_PAGE_TAG.replace("_N_T_/", "").replace(/\/page$/, "/page.tsx");
    expect(existsSync(join(process.cwd(), "src/app", route))).toBe(true);
  });
});
