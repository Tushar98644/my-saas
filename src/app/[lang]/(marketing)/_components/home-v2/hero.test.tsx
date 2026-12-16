import { renderToStaticMarkup } from "react-dom/server";
import { prerender } from "react-dom/static";
import { afterEach, describe, expect, it, vi } from "vitest";
import { HERO_CTA_ID } from "@/components/site/hero-cta-id";
import { englishMessages } from "@/i18n/messages";
import { setRootLang } from "@/i18n/testing";
import { CHROME_STORE_URL } from "@/lib/extension/store";
import type { JobCounts } from "@/lib/job-feed/counts";
import { HomeHero } from "./hero";
import { SAMPLE } from "./sample";

const counts = vi.hoisted(() => ({
  current: { open: 117_431, matchable: 5_000, updatedAt: Date.UTC(2026, 10, 29) } as JobCounts,
}));

vi.mock("@/lib/job-feed/live-counts", () => ({ loadJobCounts: async () => counts.current }));

vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  useRouter: () => ({ prefetch: () => {}, push: () => {} }),
}));

const t = englishMessages().homeHero;

const render = async () => renderToStaticMarkup(await HomeHero());

const all = (html: string, pattern: RegExp) => Array.from(html.matchAll(pattern), (m) => m[1]);

afterEach(() => {
  setRootLang("en");
  counts.current = { open: 117_431, matchable: 5_000, updatedAt: Date.UTC(2026, 10, 29) };
});

describe("home hero", () => {
  it("has one h1 with both lines, the Chrome pill and the sub line", async () => {
    const html = await render();
    expect(html.match(/<h1/g)).toHaveLength(1);
    expect(html).toContain(t.title.line1);
    expect(html).toContain(t.title.line2);
    expect(html).toContain(t.announce.tag);
    expect(html).toContain(`<strong>${/<b>(.+?)<\/b>/.exec(t.sub)?.[1]}</strong>`);
  });

  it("opens the resume picker, links the Chrome band and the store listing", async () => {
    const html = await render();
    const cta = html.match(new RegExp(`<a[^>]*id="${HERO_CTA_ID}"[^>]*>`))?.[0] ?? "";
    expect(cta).toContain('href="/studio"');
    expect(html).toContain(t.cta.add);
    expect(all(html, /<a[^>]*href="(#[^"]*)"/g)).toEqual(["#jobs"]);
    expect(html).toContain(`href="${CHROME_STORE_URL}" target="_blank" rel="noopener noreferrer"`);
    expect(html).toContain(t.cta.extension);
    for (const line of Object.values(t.assure)) expect(html).toContain(line);
  });

  it("draws two tab groups whose tabs each control a panel on the page", async () => {
    const html = await render();
    expect(all(html, /role="tablist" aria-label="([^"]*)"/g)).toEqual([t.tabs.label, t.tabs.label]);
    const controls = all(html, /role="tab"[^>]*aria-controls="([^"]*)"/g);
    const panels = all(html, /role="tabpanel" id="([^"]*)"/g);
    expect(controls).toHaveLength(4);
    expect(panels).toEqual(controls);
    expect(all(html, /role="tab"[^>]*aria-selected="(true|false)"/g)).toEqual([
      ...["true", "false"],
      ...["true", "false"],
    ]);
    expect(all(html, /role="tab"[^>]*tabindex="(-?\d)"/gi)).toEqual([
      ...["0", "-1"],
      ...["0", "-1"],
    ]);
  });

  it("labels every sample screen and keeps the drawing away from screen readers", async () => {
    const html = await render();
    expect(html).toContain(t.sample.data);
    for (const sr of [t.jobsView.sr, t.phone.jobs.sr]) {
      expect(html).toContain(sr);
    }
    expect(html).toContain(SAMPLE.person);
    expect(html).toContain(SAMPLE.email);
    expect(html).not.toMatch(/trusted by/i);
  });

  it("shows the live open-job count and the day it was built in the jobs pane", async () => {
    const html = await render();
    expect(html).toContain("117,000+ open jobs · updated ");
    expect(html).toMatch(/updated (29 Nov 2026|Nov 29, 2026)/);
  });

  it("leaves the count and date out when there is no real count", async () => {
    counts.current = { open: 40, matchable: 0 };
    const html = await render();
    expect(html).not.toContain("open jobs ·");
    expect(html).not.toContain("updated ");
    expect(html).toContain(t.jobsView.ranked);
  });

  it("renders as an async element inside a page, as the home page uses it", async () => {
    const { prelude } = await prerender(<HomeHero />);
    const html = await new Response(prelude).text();
    expect(html).toContain(t.title.line1);
    expect(html.match(/role="tabpanel"/g)).toHaveLength(4);
  });

  it("reads its words in the page's language", async () => {
    setRootLang("de");
    const html = await render();
    expect(html).toContain("Jobsuche,");
    expect(html).toContain("Beispieldaten");
    expect(html).not.toContain(t.title.line1);
  });
});
