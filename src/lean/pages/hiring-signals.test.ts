import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import type { HiringExample } from "@/app/[lang]/(marketing)/hiring-signals/examples";
import { ENABLED_LOCALES } from "@/i18n/config";
import * as publish from "@/i18n/publish";
import { resetEnvForTests } from "@/lib/env";
import { TEST_ASSETS } from "../assets";
import examples from "../fixtures/hiring-examples.json";
import { isLeanPath } from "../paths";
import { jsonLdTypes, ORIGIN } from "../testing";
import { hiringSignalsFor, hiringSignalsRoute, renderHiringSignals } from "./hiring-signals";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

// The day's three live examples on 2026-12-13.
const EXAMPLES = examples as HiringExample[];

describe("the lean hiring signals page", () => {
  it("prints no JSON-LD, in any language", async () => {
    for (const locale of ENABLED_LOCALES) {
      const html = await renderHiringSignals(locale, EXAMPLES, TEST_ASSETS);
      expect(jsonLdTypes(html), locale).toEqual([]);
    }
  });

  it("prints the waitlist form as the server did, with its script and its words", async () => {
    const html = await renderHiringSignals("en", EXAMPLES, TEST_ASSETS);
    expect(html).toContain(`<script type=module src=${TEST_ASSETS.scripts.waitlist}></script>`);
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
