import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { resetEnvForTests } from "@/lib/env";
import type { StartupSlice } from "@/lib/job-feed/public-pages";
import type { DatedReport } from "@/lib/seo-pages/hiring-report";
import { TEST_ASSETS } from "../assets";
import live from "../fixtures/live-hiring-report.json";
import jobs from "../fixtures/live-startup-jobs.json";
import { isLeanPath } from "../paths";
import { ORIGIN } from "../testing";
import { expectLikeLive, jsonLdTypes, type LivePage } from "../testing-live";
import { hiringReportFor, hiringReportRoute, renderHiringReport } from "./hiring-report";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

// The day's report and startup hub behind the saved live page (2026-12-13).
const REPORT = live.report as DatedReport;
const HUB = jobs.hub as StartupSlice;
const PAGE = live.pages["en /startup-hiring-report"] as LivePage;
const render = (report: DatedReport | null = REPORT, hub: StartupSlice | null = HUB) =>
  renderHiringReport("en", report, hub, TEST_ASSETS);

describe("the lean startup hiring report", () => {
  it("prints the live page's head, words and links, with its Dataset data", async () => {
    const html = await render();
    expectLikeLive(html, PAGE, "en /startup-hiring-report");
    expect(jsonLdTypes(html)).toEqual(["BreadcrumbList", "Dataset"]);
    const dataset = [...html.matchAll(/<script type=application\/ld\+json>(.*?)<\/script>/g)]
      .map(([, data]) => JSON.parse(data!) as Record<string, unknown>)
      .find((node) => node["@type"] === "Dataset");
    expect(dataset).toMatchObject({
      dateModified: "2026-12-13",
      distribution: [{ contentUrl: `${ORIGIN}/startup-hiring-report/data.csv` }],
    });
    expect(html).toMatch(/<body class=site-v2 data-r="\/startup-hiring-report">/);
  });

  it("draws each share as a bar against the table's largest, with the copy button's script", async () => {
    const html = await render();
    expect(html).toContain("<i style=width:100%></i>");
    expect(html).toContain(`<script type=module src=${TEST_ASSETS.lists!.copy}></script>`);
    expect(html).toContain(
      '<button type=button class="b g" data-k=Copied><span aria-live=polite>Copy citation</span></button>',
    );
    expect(html).toContain('<a href=/startup-hiring-report/data.csv download class="b g">');
  });

  it("prints the same bytes for the same report", async () => {
    expect(await render(JSON.parse(JSON.stringify(REPORT)) as DatedReport)).toBe(await render());
  });

  it("stays in its byte budget: 30 KB raw, 7 KB gzip", async () => {
    const html = await render();
    expect(Buffer.byteLength(html)).toBeLessThanOrEqual(30 * 1024);
    expect(gzipSync(html).length).toBeLessThanOrEqual(7 * 1024);
  });

  it("says so, with no numbers, no Dataset and no CSV, with no read (only during `next build`)", async () => {
    const html = await render(null, null);
    expect(html).toContain("can't be read right now");
    expect(jsonLdTypes(html)).toEqual(["BreadcrumbList"]);
    expect(html).not.toContain("data.csv");
    expect(html).not.toContain(TEST_ASSETS.lists!.copy);
  });
});

describe("the report route's answer", () => {
  const reads = () => ({ report: vi.fn(async () => REPORT), hub: vi.fn(async () => HUB) });

  it("is English only: every other language is a 404 in its own language, without reading", async () => {
    expect((await hiringReportFor("en", reads(), TEST_ASSETS)).status).toBe(200);
    for (const segment of ["es", "pt-br", "fr", "de", "xx"]) {
      const read = reads();
      const page = await hiringReportFor(segment, read, TEST_ASSETS);
      expect(page, segment).toMatchObject({ status: 404, noindex: true });
      expect(read.report).not.toHaveBeenCalled();
    }
    expect((await hiringReportFor("de", reads(), TEST_ASSETS)).html).toMatch(/<html lang=de>/);
    expect(hiringReportRoute("en")).toBe("/startup-hiring-report");
  });

  it("throws when a read fails, so ISR keeps the last good page", async () => {
    const down = async (): Promise<never> => {
      throw new Error("the read failed");
    };
    await expect(
      hiringReportFor("en", { report: down, hub: async () => HUB }, TEST_ASSETS),
    ).rejects.toThrow("the read failed");
    await expect(
      hiringReportFor("en", { report: async () => REPORT, hub: down }, TEST_ASSETS),
    ).rejects.toThrow("the read failed");
  });

  it("is a lean path; its CSV is not", () => {
    expect(isLeanPath("/startup-hiring-report")).toBe(true);
    expect(isLeanPath("/startup-hiring-report/data.csv")).toBe(false);
  });
});
