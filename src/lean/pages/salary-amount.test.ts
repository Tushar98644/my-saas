import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ROUTES } from "@/components/site/routes";
import { ENABLED_LOCALES, localeSegment, type Locale } from "@/i18n/config";
import { localizedPath, PAGE_KEYS } from "@/i18n/pages";
import { resetEnvForTests } from "@/lib/env";
import { PAY_AMOUNTS, payAmountBySlug, payAmountPath, type PayAmount } from "@/lib/pay/amounts";
import { TEST_ASSETS } from "../assets";
import live from "../fixtures/live-salary-amount.json";
import { DROPPED, headTags, ORIGIN, siteLinks, visibleText, words } from "../testing";
import { renderSalaryAmount, salaryAmountFile } from "./salary-amount";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

const item = (slug: string): PayAmount => payAmountBySlug(slug) ?? PAY_AMOUNTS[0]!;
const render = (locale: Locale, slug: string) =>
  renderSalaryAmount(locale, item(slug), TEST_ASSETS);

describe("a lean salary amount page", () => {
  it("prints the live page's head tags, less the ones the App Router dropped", async () => {
    for (const locale of ["en", "es"] as const) {
      const expected = live[locale].head.filter(([name]) => !DROPPED.has(name ?? ""));
      const html = await render(locale, "48000-a-year");
      expect(headTags(html).sort(), locale).toEqual(expected.sort());
      expect(html, locale).not.toContain("FAQPage");
      expect(html, locale).not.toContain("__next_f");
    }
  });

  it("keeps every visible word of the live page, no-break spaces included (only the repeated results are left out)", async () => {
    for (const locale of ["en", "es"] as const) {
      const lean = words(visibleText(await render(locale, "48000-a-year")));
      const missing = [...words(live[locale].text)].filter((word) => !lean.has(word));
      expect(missing, locale).toEqual([]);
    }
    expect(live.es.text).toMatch(/ /);
  });

  it("asks and answers its own question in each language, as the App Router page did", async () => {
    const en = visibleText(await render("en", "60000-a-year"));
    expect(en).toContain("$60,000 a year is $28.85 an hour, or $5,000 a month.");
    const hourly = visibleText(await render("en", "25-an-hour"));
    expect(hourly).toContain("$25 an hour is $52,000 a year, or $4,333 a month.");
    expect(hourly).toContain("$39,000");
    expect(hourly).toContain("$26 an hour");
    const de = await render("de", "60000-a-year");
    expect(headTags(de)[0]?.[1]).toMatch(/^60\.000\s€ Jahresgehalt: wie viel im Monat/);
    expect(de).toContain(
      `hreflang=x-default href=${ORIGIN}/salary-to-hourly-calculator/60000-a-year`,
    );
    // 12 € × 35 hours × 52 weeks ÷ 12 months, on France's 35-hour week.
    const fr = visibleText(await render("fr", "12-an-hour"));
    expect(fr).toMatch(/12\s€ de l'heure font 1\s820\s€ par mois, ou 21\s840\s€ par an\./);
    expect(fr).toContain("Par mois");
  });

  it("carries the calculator's words and the analytics route in the HTML", async () => {
    const html = await render("es", "48000-a-year");
    expect(html).toMatch(
      /<body class=site-v2 data-r="\/\[lang\]\/salary-to-hourly-calculator\/\[amount\]">/,
    );
    expect(html).toMatch(
      /<form data-e="[^"]+" data-i="[^"]+" data-n="[^"]*\{hours\}[^"]*\{weeks\}[^"]*">/,
    );
    expect(html).toContain(`<script type=module src=${TEST_ASSETS.calc}></script>`);
    expect(html).toContain('<img src=/brand/otto-sensei-mark.svg alt="" width=28 height=28>');
    expect(html).toMatch(/<html lang=es>/);
  });

  it("stays in its byte budget: English 7.8 KB, Spanish 8.5 KB, the rest 8.6 KB", async () => {
    const budget: Record<Locale, number> = {
      en: 7800,
      es: 8500,
      "pt-BR": 8600,
      fr: 8600,
      de: 8600,
    };
    for (const locale of ENABLED_LOCALES) {
      let largest = 0;
      for (const amount of PAY_AMOUNTS) {
        const html = await renderSalaryAmount(locale, amount, TEST_ASSETS);
        largest = Math.max(largest, Buffer.byteLength(html));
      }
      expect(largest, locale).toBeLessThanOrEqual(budget[locale]);
    }
  });

  it("links only to pages that exist, across every page in every language", async () => {
    const lean = new Set(
      ENABLED_LOCALES.flatMap((locale) =>
        PAY_AMOUNTS.map((amount) => localizedPath(locale, payAmountPath(amount.slug))),
      ),
    );
    const app = new Set([
      ...ENABLED_LOCALES.flatMap((locale) => PAGE_KEYS.map((key) => localizedPath(locale, key))),
      ROUTES.studio,
      ROUTES.dashboard,
      ROUTES.dashboardJobs,
    ]);
    const broken = new Set<string>();
    let links = 0;
    for (const locale of ENABLED_LOCALES) {
      for (const amount of PAY_AMOUNTS) {
        const page = new URL(localizedPath(locale, payAmountPath(amount.slug)), ORIGIN);
        const html = await renderSalaryAmount(locale, amount, TEST_ASSETS);
        for (const url of siteLinks(html, page)) {
          links += 1;
          if (url.hash && url.pathname === page.pathname) continue;
          if (!lean.has(url.pathname) && !app.has(url.pathname)) broken.add(url.pathname);
        }
      }
    }
    expect([...broken]).toEqual([]);
    expect(links).toBeGreaterThan(1350 * 40);
  });

  it("is written where next.config.ts rewrites its address", () => {
    for (const locale of ENABLED_LOCALES) {
      expect(salaryAmountFile(locale, item("25-an-hour"))).toBe(
        `_l/p/${localeSegment(locale)}/salary/25-an-hour.html`,
      );
    }
  });
});
