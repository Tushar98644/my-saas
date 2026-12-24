import { describe, expect, it, vi } from "vitest";
import { ENABLED_LOCALES } from "@/i18n/config";
import type { StartupSlice } from "@/features/jobs/lib/companies/public-pages";
import { TEST_ASSETS } from "@/lean/assets";
import startups from "@/lean/fixtures/startup-jobs.json";
import { startupFacetFor, startupHubFor } from "./startup-jobs";

vi.mock("@/content/kept", () => import("@/content/kept-all"));

const HUB = startups.hub as unknown as StartupSlice;
const YC: StartupSlice = {
  ...HUB,
  total: 10079,
  companyCount: 1240,
  remote: 3830,
  jobs: HUB.jobs.slice(0, 4).map((job, at) => ({ ...job, yc: at < 3 ? "W24" : null })),
};
const reads = (slice: StartupSlice) => ({
  hub: async () => HUB,
  slice: async () => slice,
});
const words = (html: string) => html.replace(/<[^>]+>/g, "").replaceAll("&#39;", "'");

describe("the Y Combinator jobs page", () => {
  it("says what people search, with the day's numbers, in the title and the first lines", async () => {
    const { html, status } = await startupFacetFor("en", "yc", reads(YC), TEST_ASSETS);
    expect(status).toBe(200);
    expect(html).toContain("<title>Y Combinator jobs: 10,079 roles at YC startups");
    const text = words(html);
    expect(text).toContain("10,079 open YC startup jobs at 1,240 companies from Y Combinator");
    expect(text).toContain("38% of these jobs are remote");
    expect(text).toContain("engineering (9,913), sales (5,335), and operations (2,320)");
    expect(text).toContain("San Francisco (4,433)");
    expect(text).toContain("(YC W24)");
    expect(html).toContain("https://www.ycombinator.com/jobs");
    expect(html).toContain("/blog/how-to-get-a-job-at-a-yc-startup");
  });

  it("fills every number in every language", async () => {
    for (const locale of ENABLED_LOCALES) {
      const { html } = await startupFacetFor(locale, "yc", reads(YC), TEST_ASSETS);
      expect(html, locale).not.toMatch(
        /\{(?:count|companies|percent|roles|cities|names)\}|&lt;link/,
      );
    }
  });

  it("claims nothing when there are no jobs, and is linked from the startup jobs page", async () => {
    const none = await startupFacetFor(
      "en",
      "yc",
      reads({ ...YC, total: 0, jobs: [] }),
      TEST_ASSETS,
    );
    expect(none.noindex).toBe(true);
    expect(none.html).toContain("<title>Y Combinator jobs");
    expect(none.html).not.toContain("yc-title");
    const hub = await startupHubFor("en", async () => HUB, TEST_ASSETS);
    expect(words(hub.html)).toContain("Y Combinator jobs: 4,881 open roles at YC startups today.");
  });
});
