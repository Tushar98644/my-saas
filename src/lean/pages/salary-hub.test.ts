import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ROUTES } from "@/components/site/routes";
import { ENABLED_LOCALES, localeSegment, type Locale } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import { localizedPath, PAGE_KEYS } from "@/i18n/pages";
import { isPublished } from "@/i18n/publish";
import { resetEnvForTests } from "@/lib/env";
import { PAY_AMOUNTS, payAmountBySlug, payAmountsFor } from "@/lib/pay/amounts";
import { SEO_LIMITS } from "@/lib/seo/limits";
import { SALARY_CALCULATOR_PAGE } from "@/lib/seo-pages/pages";
import { TEST_ASSETS } from "../assets";
import live from "../fixtures/live-salary-hub.json";
import { isLeanPath, LEAN_LANGS } from "../paths";
import {
  DROPPED,
  headTags,
  OLD_FOOTER_WORDS,
  ORIGIN,
  siteLinks,
  visibleText,
  words,
} from "../testing";
import { salaryAmountFile } from "./salary-amount";
import { renderSalaryHub, SALARY_HUB_PATH, salaryHubFile } from "./salary-hub";
import { SALARY_WEEK_SLUG, salaryWeekFile } from "./salary-week";
import { SALARY_ES_NET_SLUG, salaryEsNetFile } from "./salary-es-net";
import { SALARY_MX_NET_SLUG, salaryMxNetFile } from "./salary-mx-net";
import { salaryMxAguinaldoFile, salaryMxFiniquitoFile } from "./salary-mx-labor";
import { MX_AGUINALDO_SLUG, MX_FINIQUITO_SLUG } from "@/lib/pay/mx-labor-words";
import { SALARY_NET_SLUG, salaryNetFile } from "./salary-net";
import { salaryLaborFile } from "./salary-br-labor";
import { LABOR_KINDS } from "@/lib/pay/br-labor-form";
import { BR_LABOR_SLUG } from "@/lib/pay/br-labor-words";
import { IN_HAND_HUB_SLUG, IN_LABOUR_SLUG } from "@/lib/pay/in-copy";
import { IN_LABOUR_KINDS } from "@/lib/pay/in-labour";
import { inLabourFile } from "./salary-in-labour";
import { inHandHubFile } from "./salary-lpa";

// Every company and amount has its page here (kept.test.ts checks the real list).
vi.mock("@/lib/seo-pages/kept", () => import("@/lib/seo-pages/kept-all"));
vi.mock("@/lib/pay/kept-amounts", () => ({ keptAmount: () => true }));

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

const render = (locale: Locale) => renderSalaryHub(locale, TEST_ASSETS);

type Node = Record<string, unknown>;
const jsonLd = (html: string): Node[] =>
  [...html.matchAll(/<script type=application\/ld\+json>([\s\S]*?)<\/script>/g)].map(
    (match) => JSON.parse(match[1]!) as Node,
  );

// An amount page's address, as the lean build names its file (src/lean/build.ts).
const AMOUNT = new RegExp(`^(?:/(${LEAN_LANGS}))?${SALARY_HUB_PATH}/([^/]+)$`);

describe("the lean salary hub", () => {
  it("prints the live page's head tags, less the ones the App Router dropped", async () => {
    const expected = live.en.head.filter(([name]) => !DROPPED.has(name ?? ""));
    const html = await render("en");
    expect(headTags(html).sort()).toEqual(expected.sort());
    expect(html).not.toContain("FAQPage");
    expect(html).not.toContain("__next_f");
    for (const locale of ENABLED_LOCALES) {
      const tags = headTags(await render(locale));
      const own = `${ORIGIN}${localizedPath(locale, SALARY_HUB_PATH)}`;
      expect(
        tags.filter(([name]) => name?.startsWith("alternate:")),
        locale,
      ).toHaveLength(6);
      expect(tags, locale).toContainEqual(["canonical", own]);
      expect(tags, locale).toContainEqual(["alternate:x-default", `${ORIGIN}${SALARY_HUB_PATH}`]);
    }
  });

  it("fits a search result in every language, with the page entry's English title and description", async () => {
    const en = headTags(await render("en"));
    expect(en).toContainEqual(["title", `${SALARY_CALCULATOR_PAGE.title} · Otto Sensei`]);
    expect(en).toContainEqual(["description", SALARY_CALCULATOR_PAGE.description]);
    const { min, max } = SEO_LIMITS.description;
    for (const locale of ENABLED_LOCALES) {
      const tags = new Map(headTags(await render(locale)).map(([name, value]) => [name, value]));
      const own = tags.get("title") ?? "";
      const text = tags.get("description") ?? "";
      expect(own.length, own).toBeLessThanOrEqual(SEO_LIMITS.title);
      expect(own.length, own).toBeGreaterThanOrEqual(40);
      expect(text.length, text).toBeGreaterThanOrEqual(min);
      expect(text.length, text).toBeLessThanOrEqual(max);
      expect(await isPublished(locale, SALARY_HUB_PATH), locale).toBe(true);
    }
  });

  it("keeps every visible word of the live page (Otto's title is his image's alt, the menu's word its label)", async () => {
    const html = await render("en");
    const alts = [...html.matchAll(/\salt="([^"]*)"/g)].map(([, alt]) => alt);
    const lean = words([visibleText(html), ...alts].join(" "));
    const missing = [...words(live.en.text)].filter(
      (word) => !lean.has(word) && !OLD_FOOTER_WORDS.has(word),
    );
    expect(missing).toEqual(["Menu"]);
    expect(html).toContain("<button aria-label=Menu>");
  });

  it("keeps the free tool's structured data, one h1, and no-break spaces in Spanish and French", async () => {
    for (const locale of ENABLED_LOCALES) {
      const html = await render(locale);
      expect(html.match(/<h1/g), locale).toHaveLength(1);
      const [app, ...rest] = jsonLd(html);
      expect(rest, locale).toEqual([]);
      expect(app, locale).toMatchObject({
        "@type": "WebApplication",
        "@id": `${ORIGIN}${localizedPath(locale, SALARY_HUB_PATH)}#app`,
        isAccessibleForFree: true,
        inLanguage: locale,
      });
    }
    const t = await loadMessages("es", "salaryCalculator");
    expect(visibleText(await render("es"))).toContain(t.title);
    expect(visibleText(await render("es"))).toContain("7\u00a0€ la hora");
    expect(visibleText(await render("fr"))).toContain("7\u00a0€ de l'heure");
  });

  it("opens the calculator as the App Router page did: empty pay, by the year, the language's currency, 40 hours", async () => {
    const en = await render("en");
    expect(en).toMatch(
      /<form class=z data-l="Hourly\|Daily\|Weekly\|Every two weeks\|Monthly\|Yearly" data-i="[^"]+" data-n="[^"]*\{hours\}[^"]*\{weeks\}[^"]*">/,
    );
    expect(en).toContain("<input name=a placeholder=52,000>");
    expect(en).toContain("<option selected>Year</select>");
    expect(en).toContain("<option selected>USD");
    expect(en).toContain("<input name=h value=40>");
    expect(en).toContain("<input name=w value=52 aria-describedby=wh>");
    expect(en).toContain(
      "<output><p class=e>Enter your pay to see it in every period.</p></output>",
    );
    expect(en).toContain(`<script type=module src=${TEST_ASSETS.calc}></script>`);
    expect(en).toMatch(/<body class=site-v2 data-r="\/salary-to-hourly-calculator">/);
    const fr = await render("fr");
    expect(fr).toContain("<option selected>EUR");
    expect(fr).toContain("<input name=h value=40>");
    expect(fr).toMatch(/<body class=site-v2 data-r="\/\[lang\]\/salary-to-hourly-calculator">/);
    expect(fr).toMatch(/<html lang=fr>/);
  });

  it("stays in its byte budget: English 29.5 KB, Spanish 32.1 KB, the rest more for their monthly amounts", async () => {
    // Brazil's, France's and Germany's hubs also link their monthly amounts (and Brazil its CLT week); France's run
    // in 50 € steps from 1 800 to 3 000 €. Spain's links Mexico's net pay, finiquito and aguinaldo calculators too.
    // Every hub ends on three more tools (about 1.2 KB, no script).
    const budget: Record<Locale, number> = {
      en: 29_500,
      es: 32_100,
      "pt-BR": 38_600,
      fr: 37_300,
      de: 36_000,
    };
    for (const locale of ENABLED_LOCALES) {
      expect(Buffer.byteLength(await render(locale)), locale).toBeLessThanOrEqual(budget[locale]);
    }
  });

  it("links all 270 amounts, its language's months, Brazil's week guide, the net pay calculators and India's calculators to their lean files, and nothing else", async () => {
    const app = new Set([
      ...ENABLED_LOCALES.flatMap((locale) => PAGE_KEYS.map((key) => localizedPath(locale, key))),
      ROUTES.studio,
      ROUTES.dashboard,
      ROUTES.dashboardJobs,
    ]);
    for (const locale of ENABLED_LOCALES) {
      const page = new URL(localizedPath(locale, SALARY_HUB_PATH), ORIGIN);
      const files = new Set<string>();
      const broken: string[] = [];
      for (const url of siteLinks(await render(locale), page)) {
        if (url.hash && url.pathname === page.pathname) continue;
        const amount = AMOUNT.exec(url.pathname);
        const item = amount ? payAmountBySlug(amount[2] ?? "", locale) : undefined;
        const own = (amount?.[1] ?? "en") === localeSegment(locale);
        if (amount && item && own) {
          expect(isLeanPath(url.pathname)).toBe(true);
          files.add(salaryAmountFile(locale, item));
        } else if (amount?.[2] === SALARY_WEEK_SLUG && own && locale === "pt-BR") {
          expect(isLeanPath(url.pathname)).toBe(true);
          files.add(salaryWeekFile());
        } else if (amount?.[2] === SALARY_NET_SLUG && own && locale === "pt-BR") {
          expect(isLeanPath(url.pathname)).toBe(true);
          files.add(salaryNetFile());
        } else if (
          LABOR_KINDS.some((kind) => BR_LABOR_SLUG[kind] === amount?.[2]) &&
          own &&
          locale === "pt-BR"
        ) {
          expect(isLeanPath(url.pathname)).toBe(true);
          const kind = LABOR_KINDS.find((k) => BR_LABOR_SLUG[k] === amount?.[2])!;
          files.add(salaryLaborFile(kind));
        } else if (amount?.[2] === SALARY_ES_NET_SLUG && own && locale === "es") {
          expect(isLeanPath(url.pathname)).toBe(true);
          files.add(salaryEsNetFile());
        } else if (amount?.[2] === SALARY_MX_NET_SLUG && own && locale === "es") {
          expect(isLeanPath(url.pathname)).toBe(true);
          files.add(salaryMxNetFile());
        } else if (
          (amount?.[2] === MX_FINIQUITO_SLUG || amount?.[2] === MX_AGUINALDO_SLUG) &&
          own &&
          locale === "es"
        ) {
          expect(isLeanPath(url.pathname)).toBe(true);
          files.add(
            amount[2] === MX_FINIQUITO_SLUG ? salaryMxFiniquitoFile() : salaryMxAguinaldoFile(),
          );
        } else if (amount?.[2] === IN_HAND_HUB_SLUG && own && locale === "en") {
          // India's in-hand hub and its gratuity, hike and leave calculators, linked from the English hub
          // since 2026-12-16.
          expect(isLeanPath(url.pathname)).toBe(true);
          files.add(inHandHubFile());
        } else if (
          IN_LABOUR_KINDS.some((kind) => IN_LABOUR_SLUG[kind] === amount?.[2]) &&
          own &&
          locale === "en"
        ) {
          expect(isLeanPath(url.pathname)).toBe(true);
          files.add(inLabourFile(IN_LABOUR_KINDS.find((k) => IN_LABOUR_SLUG[k] === amount?.[2])!));
        } else if (!app.has(url.pathname)) broken.push(url.pathname);
      }
      expect(broken, locale).toEqual([]);
      const own = { "pt-BR": 7, es: 4, en: 4 } as Partial<Record<Locale, number>>;
      expect(files.size, locale).toBe(payAmountsFor(locale).length + (own[locale] ?? 0));
      expect(PAY_AMOUNTS).toHaveLength(270);
    }
  });

  it("is written where next.config.ts rewrites its address", () => {
    for (const locale of ENABLED_LOCALES) {
      expect(salaryHubFile(locale)).toBe(`_l/p/${localeSegment(locale)}/salary.html`);
    }
  });
});
