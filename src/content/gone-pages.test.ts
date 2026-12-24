import { mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterAll, afterEach, describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { ENABLED_LOCALES, localeSegment } from "@/i18n/config";
import { getLocalize, isPublished, publishedLocales } from "@/i18n/publish";
import { setRootLang } from "@/i18n/testing";
import { TEST_ASSETS } from "@/lean/assets";
import { writeGuidePages } from "@/lean/guides-build";
import { redirectOf, vercelRouter } from "@/lean/routing-testing";
import { gonePages } from "./kept";

const GONE = ENABLED_LOCALES.flatMap((locale) =>
  gonePages(locale).map((page) => ({
    locale,
    page,
    address: `/${localeSegment(locale)}${page}`,
  })),
);

let dir = "";
afterEach(() => setRootLang("en"));
afterAll(() => rm(dir, { recursive: true, force: true }));

describe("translations taken down", () => {
  it("go to the same page in English for good, in one step", async () => {
    const { target } = await vercelRouter(({ source }) => source.includes("/:page("));
    expect(GONE.length).toBeGreaterThan(0);
    for (const { locale, page, address } of GONE) {
      expect(locale).not.toBe("en");
      expect(await redirectOf(address)).toEqual({ to: page, permanent: true });
      expect(target(address)).toBe(page);
      expect(await redirectOf(`${address}?ref=x`)).toEqual({
        to: `${page}?ref=x`,
        permanent: true,
      });
      expect(await redirectOf(page), page).toBeUndefined();
      expect(await isPublished("en", page), page).toBe(true);
    }
    expect(await redirectOf("/de/resume-examples/hr")).toBeUndefined();
  });

  it("leave hreflang, the sitemap and links on the pages drawn per visit", async () => {
    const listed = JSON.stringify(await sitemap());
    for (const { locale, page, address } of GONE) {
      expect(await publishedLocales(page)).not.toContain(locale);
      expect(listed).not.toContain(`${address}"`);
      setRootLang(localeSegment(locale));
      const href = await getLocalize();
      expect(href(page)).toBe(page);
      expect(href("/resume-examples/hr")).toBe(`/${localeSegment(locale)}/resume-examples/hr`);
    }
  });

  it("have no file, and no guide in any language links to them", async () => {
    dir = await mkdtemp(path.join(tmpdir(), "gone-"));
    const pages = await writeGuidePages(dir, TEST_ASSETS);
    const files = await readdir(dir, { recursive: true });
    expect(files.filter((file) => file.endsWith(".html"))).toHaveLength(pages.length);
    for (const { locale, page } of GONE)
      expect(pages.some((written) => written.locale === locale && written.path === page)).toBe(
        false,
      );
    const dead = new RegExp(`(?:${GONE.map(({ address }) => address).join("|")})(?=["?#\\s>])`);
    for (const { file } of pages)
      expect(dead.exec(await readFile(path.join(dir, file), "utf8"))?.[0], file).toBeUndefined();
  }, 120_000);
});
