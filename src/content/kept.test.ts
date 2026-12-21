import { describe, expect, it } from "vitest";
import { ENABLED_LOCALES, type Locale } from "@/i18n/config";
import { PAGE_KEYS } from "@/i18n/pages";
import { isPublished, publishedLocales } from "@/i18n/publish";
import { TEST_ASSETS } from "@/lean/assets";
import { renderSalaryAmount } from "@/lean/pages/salary-amount";
import { renderSalaryHub } from "@/lean/pages/salary-hub";
import { payAmountPath, payAmountsFor } from "@/features/salaries/lib/amounts";
import { keptIn, keptLinks, worthAPage } from "./kept";
import KEPT from "./kept-companies.json";

const OTHERS = ENABLED_LOCALES.filter((locale) => locale !== "en");

describe("which companies get a page", () => {
  it("is those with five jobs; one that has a page keeps it down to three", () => {
    const at = (jobs: number, had?: boolean) => worthAPage({ slug: "no-such-co", jobs }, had);
    expect([0, 1, 4, 5, 90].map((jobs) => at(jobs))).toEqual([false, false, false, true, true]);
    expect([0, 2, 3, 4].map((jobs) => at(jobs, true))).toEqual([false, false, true, true]);
  });

  it("is also those on the kept list, while they have a job", () => {
    expect(worthAPage({ slug: "headspace", jobs: 1 })).toBe(true);
    expect(worthAPage({ slug: "headspace", jobs: 0 })).toBe(false);
  });

  it("reads every line of the list as slugs, each once and under its own letter", () => {
    const seen = new Set<string>();
    for (const [letter, line] of Object.entries(KEPT))
      for (const item of line.split(" ")) {
        expect(item).toMatch(/^[a-z0-9][a-z0-9-]*(:[defp]+)?$/);
        const slug = item.split(":")[0]!;
        expect(/^[a-z]/.test(slug) ? slug[0] : "0").toBe(letter);
        expect(seen.has(slug), slug).toBe(false);
        seen.add(slug);
      }
    expect(seen.size).toBeGreaterThan(3_000);
  });
});

describe("which languages have a page", () => {
  it("is English for every company, and another language only where the list says so", async () => {
    // "3m:dep" on the list.
    expect(await publishedLocales("/companies/3m")).toEqual(["en", "es", "pt-BR", "de"]);
    expect(await publishedLocales("/companies/no-such-co")).toEqual(["en"]);
    expect(await publishedLocales("/companies/constructor")).toEqual(["en"]);
  });

  it("leaves every other page alone", async () => {
    for (const locale of OTHERS) {
      for (const path of ["/companies", "/companies/a-z/b", "/companies/ats/workday"])
        expect(await isPublished(locale, path), `${locale} ${path}`).toBe(true);
      expect(keptIn(locale, "/salary-to-hourly-calculator")).toBe(true);
    }
  });

  it("links a page a language doesn't have in English", () => {
    const href = keptLinks("fr", new Set(PAGE_KEYS));
    expect(href("/companies/3m")).toBe("/companies/3m");
    expect(href("/companies/florence-healthcare-eu?ref=x")).toBe(
      "/fr/companies/florence-healthcare-eu?ref=x",
    );
    expect(href("/companies")).toBe("/fr/companies");
  });
});

describe("the salary amounts", () => {
  const addresses = (locale: Locale) =>
    new Set(payAmountsFor(locale).map((item) => payAmountPath(item.slug)));

  it("have an English page for every hour and year another language has", () => {
    const english = addresses("en");
    for (const locale of OTHERS)
      for (const item of payAmountsFor(locale))
        if (item.period !== "month")
          expect(english.has(payAmountPath(item.slug)), `${locale} ${item.slug}`).toBe(true);
  });

  it("are never linked, or named as a translation, where they have no page", async () => {
    const pages = new Map(ENABLED_LOCALES.map((locale) => [locale as string, addresses(locale)]));
    const missing = new Set<string>();
    let links = 0;
    const check = (html: string, from: string) => {
      for (const [, link] of html.matchAll(/href="?([^\s">]+)/g)) {
        const { pathname } = new URL(link!, `https://www.ottosensei.com${from}`);
        const found = /^(?:\/(es|pt-br|fr|de))?(\/salary-to-hourly-calculator\/\d+-an?-\w+)$/.exec(
          pathname,
        );
        if (!found) continue;
        links += 1;
        const locale = found[1] === "pt-br" ? "pt-BR" : (found[1] ?? "en");
        if (!pages.get(locale)!.has(found[2]!)) missing.add(`${from} -> ${pathname}`);
      }
    };
    for (const locale of ENABLED_LOCALES) {
      const prefix = locale === "en" ? "" : `/${locale.toLowerCase()}`;
      check(await renderSalaryHub(locale, TEST_ASSETS), `${prefix}/salary-to-hourly-calculator`);
      for (const item of payAmountsFor(locale))
        check(
          await renderSalaryAmount(locale, item, TEST_ASSETS),
          `${prefix}${payAmountPath(item.slug)}`,
        );
    }
    expect([...missing]).toEqual([]);
    expect(links).toBeGreaterThan(5_000);
  }, 30_000);
});
