import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { HiringExample } from "@/app/[lang]/(marketing)/hiring-signals/examples";
import { ENABLED_LOCALES, type Locale } from "@/i18n/config";
import * as publish from "@/i18n/publish";
import { resetEnvForTests } from "@/lib/env";
import { TEST_ASSETS } from "../assets";
import live from "../fixtures/live-hiring-signals.json";
import { isLeanPath } from "../paths";
import { ORIGIN } from "../testing";
import { expectLikeLive, jsonLdTypes, livePage, type LivePage } from "../testing-live";
import { hiringSignalsFor, hiringSignalsRoute, renderHiringSignals } from "./hiring-signals";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

// The day's three live examples behind the saved live pages (2026-12-13).
const EXAMPLES = live.examples as HiringExample[];
// A language whose live page was read on another day renders from its own examples.
const examplesIn = (locale: string) =>
  ((live as { byLocale?: Record<string, unknown> }).byLocale?.[locale] as HiringExample[]) ??
  EXAMPLES;
const PAGES = live.pages as Record<string, LivePage>;

describe("the lean hiring signals page", () => {
  it("prints the live page's head, words and links in every language", async () => {
    for (const [key, page] of Object.entries(PAGES)) {
      const { locale } = livePage(key);
      const html = await renderHiringSignals(locale as Locale, examplesIn(locale), TEST_ASSETS);
      expectLikeLive(html, page, key);
      expect(jsonLdTypes(html), key).toEqual([]);
    }
  });

  it("prints the waitlist form as the server did, with its script and its words", async () => {
    const html = await renderHiringSignals("en", EXAMPLES, TEST_ASSETS);
    expect(html).toContain(`<script type=module src=${TEST_ASSETS.lists!.waitlist}></script>`);
    expect(html).toContain("<form novalidate data-p=/hiring-signals ");
    expect(html).toContain("data-d=\"You're on the list. We'll email you if we build it.\"");
    expect(html).toContain("<input type=checkbox name=features value=alerts>");
    expect(html).toContain(
      "<input type=email name=email autocomplete=email required maxlength=254 id=we aria-describedby=we-h>",
    );
    expect(await renderHiringSignals("de", EXAMPLES, TEST_ASSETS)).toContain(
      "data-p=/de/hiring-signals",
    );
    expect(html).toMatch(/<body class=site-v2 data-r="\/hiring-signals">/);
    expect(hiringSignalsRoute("es")).toBe("/[lang]/hiring-signals");
  });

  it("says the live example isn't available when the examples can't be read", async () => {
    const html = await renderHiringSignals("en", null, TEST_ASSETS);
    expect(html).toContain("The live example isn't available right now. Try again later.");
    expect(html).not.toContain("<table");
  });

  it("prints the same bytes for the same examples, within its budget: 16 KB raw, 5 KB gzip", async () => {
    for (const locale of ENABLED_LOCALES) {
      const html = await renderHiringSignals(locale, EXAMPLES, TEST_ASSETS);
      expect(await renderHiringSignals(locale, structuredClone(EXAMPLES), TEST_ASSETS)).toBe(html);
      expect(Buffer.byteLength(html), locale).toBeLessThanOrEqual(16 * 1024);
      expect(gzipSync(html).length, locale).toBeLessThanOrEqual(5 * 1024);
    }
  });
});

describe("the hiring signals route's answer", () => {
  it("renders in every published language, and is a 404 elsewhere without reading", async () => {
    for (const segment of ["en", "es", "pt-br", "fr", "de"])
      expect((await hiringSignalsFor(segment, async () => EXAMPLES, TEST_ASSETS)).status).toBe(200);
    const read = vi.fn(async () => EXAMPLES);
    expect((await hiringSignalsFor("xx", read, TEST_ASSETS)).status).toBe(404);
    const published = vi
      .spyOn(publish, "isPublished")
      .mockImplementation(async (locale) => locale !== "fr");
    try {
      const page = await hiringSignalsFor("fr", read, TEST_ASSETS);
      expect(page).toMatchObject({ status: 404, noindex: true });
      expect(page.html).toMatch(/<html lang=fr>/);
    } finally {
      published.mockRestore();
    }
    expect(read).not.toHaveBeenCalled();
    expect(isLeanPath("/fr/hiring-signals")).toBe(true);
  });
});
