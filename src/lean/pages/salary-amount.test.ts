import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { ROUTES } from "@/components/site/routes";
import { ENABLED_LOCALES, localeSegment, type Locale } from "@/i18n/config";
import { localizedPath, PAGE_KEYS } from "@/i18n/pages";
import { resetEnvForTests } from "@/lib/env";
import { fullTitle } from "@/components/site/page-metadata";
import { amountMeta, money } from "@/lib/pay/amount-copy";
import {
  PAY_AMOUNTS,
  payAmountBySlug,
  payAmountPath,
  payAmountsFor,
  type PayAmount,
} from "@/lib/pay/amounts";
import { cltWeekOn } from "@/lib/pay/clt";
import { DEFAULT_SCHEDULE, payIn } from "@/lib/pay/convert";
import { loadMessages } from "@/i18n/messages";
import { SEO_LIMITS } from "@/lib/seo/limits";
import { TEST_ASSETS } from "../assets";
import live from "../fixtures/live-salary-amount.json";
import {
  DROPPED,
  headTags,
  OLD_FOOTER_WORDS,
  ORIGIN,
  siteLinks,
  visibleText,
  words,
} from "../testing";
import { renderSalaryAmount, salaryAmountFile } from "./salary-amount";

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

const item = (slug: string, locale: Locale = "en"): PayAmount =>
  payAmountBySlug(slug, locale) ?? PAY_AMOUNTS[0]!;
// After 16/12/2026, when Brazil's legal week is 42 hours (divisor 210).
const ON = new Date("2026-12-20T12:00:00Z");
const render = (locale: Locale, slug: string, on = ON) =>
  renderSalaryAmount(locale, item(slug, locale), TEST_ASSETS, on);
const titleOf = (html: string) => headTags(html).find(([name]) => name === "title")?.[1];
const ogTitleOf = (html: string) => headTags(html).find(([name]) => name === "og:title")?.[1];

// The figure a page's title answers, worked out here from the pay sums alone: English asks an hour's pay by the
// year and a year's by the hour; the others ask both by the month; a month asks the hour. Brazil divides a month
// by the legal week's divisor and multiplies an hour by it.
function answerOf(locale: Locale, pay: PayAmount, on: Date): string {
  if (locale === "pt-BR") {
    const { divisor } = cltWeekOn(on);
    if (pay.period === "hour") return money(pay.amount * divisor, locale, false);
    if (pay.period === "month") return money(pay.amount / divisor, locale, true);
    return money(pay.amount / 12, locale, false);
  }
  const hoursPerWeek = locale === "fr" ? 35 : 40;
  const sums = payIn(pay.amount, pay.period, { ...DEFAULT_SCHEDULE, hoursPerWeek });
  if (pay.period === "month") return money(sums.hour, locale, true);
  if (locale === "en") {
    return pay.period === "hour" ? money(sums.year, locale, false) : money(sums.hour, locale, true);
  }
  return money(sums.month, locale, false);
}

describe("a lean salary amount page", () => {
  it("prints the live page's head tags, less the ones the App Router dropped (titles now answer, below)", async () => {
    // Since 2026-12-13 the title carries the answer, and Spanish words its amounts and year as Spain does.
    const rewritten = new Set(["title", "og:title", "description", "og:description"]);
    const kept = ([name]: (string | undefined)[]) => !rewritten.has(name ?? "");
    for (const locale of ["en", "es"] as const) {
      const expected = live[locale].head.filter(([name]) => !DROPPED.has(name ?? ""));
      const html = await render(locale, "48000-a-year");
      expect(headTags(html).filter(kept).sort(), locale).toEqual(expected.filter(kept).sort());
      expect(html, locale).not.toContain("FAQPage");
      expect(html, locale).not.toContain("__next_f");
    }
  });

  it("keeps every visible word of the live page, no-break spaces included (only the repeated results are left out)", async () => {
    // Spanish writes its amounts as Spain does since 2026-12-13 (48.000 €, was EUR 48,000), so English alone.
    for (const locale of ["en"] as const) {
      const lean = words(visibleText(await render(locale, "48000-a-year")));
      const missing = [...words(live[locale].text)].filter(
        (word) => !lean.has(word) && !OLD_FOOTER_WORDS.has(word),
      );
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
    expect(headTags(de)[0]?.[1]).toMatch(/^60\.000\s€ Jahresgehalt: wie viel im Monat\? 5\.000\s€/);
    expect(de).toContain(
      `hreflang=x-default href=${ORIGIN}/salary-to-hourly-calculator/60000-a-year`,
    );
    // 12 € × 35 hours × 52 weeks ÷ 12 months, on France's 35-hour week.
    const fr = visibleText(await render("fr", "12-an-hour"));
    expect(fr).toMatch(/12\s€ de l'heure font 1\s820\s€ par mois, ou 21\s840\s€ par an\./);
    expect(fr).toContain("Par mois");
  });

  it("answers in its title, after the searched words, in every language, and fits a search result", async () => {
    expect(titleOf(await render("en", "25-an-hour"))).toBe(
      "$25 an hour is how much a year? $52,000 · Otto Sensei",
    );
    const en = await render("en", "75000-a-year");
    expect(titleOf(en)).toBe("$75,000 a year is how much an hour? $36.06 · Otto Sensei");
    expect(ogTitleOf(en)).toBe(titleOf(en));
    expect(titleOf(await render("pt-BR", "3000-a-month"))).toBe(
      `R$\u00a03.000 por mês dá quanto por hora? R$\u00a014,29 · Otto Sensei`,
    );
    // Before 16/12/2026 the week is 44 hours, divisor 220.
    expect(titleOf(await render("pt-BR", "3000-a-month", new Date("2026-12-14T12:00:00Z")))).toBe(
      `R$\u00a03.000 por mês dá quanto por hora? R$\u00a013,64 · Otto Sensei`,
    );
    // Too long with the brand, so the brand goes.
    const es = await render("es", "30000-a-year");
    expect(titleOf(es)).toBe("30.000\u00a0€ brutos al año, ¿cuánto es al mes? 2.500\u00a0€");
    expect(ogTitleOf(es)).toBe(titleOf(es));
    for (const locale of ENABLED_LOCALES) {
      const t = (await loadMessages(locale, "salaryCalculator")).amount;
      for (const pay of payAmountsFor(locale)) {
        const meta = amountMeta(t, pay, locale, ON);
        // France's monthly pages answer the net pay (below).
        if (locale !== "fr" || pay.period !== "month") {
          expect(meta.title, `${locale} ${pay.slug}`).toBe(
            `${meta.question} ${answerOf(locale, pay, ON)}`,
          );
        }
        if (locale === "fr" && pay.period === "month") {
          expect(meta.description.length, meta.description).toBeLessThanOrEqual(
            SEO_LIMITS.description.max,
          );
        }
        expect(fullTitle(meta).length, meta.title).toBeLessThanOrEqual(SEO_LIMITS.title);
        expect(meta.title.startsWith(money(pay.amount, locale)), meta.title).toBe(true);
      }
    }
  });

  it("answers France's monthly pages in net, for a non-cadre and a cadre, and keeps the hourly pay", async () => {
    const html = await render("fr", "2200-a-month");
    expect(titleOf(html)).toBe(
      "2\u202f200\u00a0€ brut en net : 1\u202f720\u00a0€ net par mois · Otto Sensei",
    );
    const description = headTags(html).find(([name]) => name === "description")?.[1] ?? "";
    expect(description).toContain("1\u202f720\u00a0€ net par mois (20\u202f635\u00a0€ par an)");
    expect(description).toContain("14,51\u00a0€");
    const text = visibleText(html);
    expect(text).toContain("2\u202f200\u00a0€ brut, combien en net ?");
    expect(text).toContain(
      "2\u202f200\u00a0€ brut par mois font environ 1\u202f720\u00a0€ net pour un salarié non-cadre du privé et 1\u202f716\u00a0€ pour un cadre, soit 14,51\u00a0€ brut de l'heure.",
    );
    // Net after the taux neutre: 1,3 % of 1 802,84 € taxable for a non-cadre.
    expect(text).toMatch(
      /Non-cadre 1\u202f720\u00a0€ 20\u202f635\u00a0€ 1\u202f696\u00a0€ \(1,3\u00a0%\)/,
    );
    expect(text).toContain("Par heure 14,51\u00a0€");
    // 50 € steps between 1 800 and 3 000 €, linked to their neighbours.
    for (const slug of ["2150-a-month", "2250-a-month"]) expect(html).toContain(`<a href=${slug}>`);
    expect(visibleText(await render("fr", "12-an-hour"))).not.toContain("Non-cadre");
    expect(visibleText(await render("de", "3000-a-month"))).not.toContain("Non-cadre");
  });

  it("gives Brazil the CLT's hourly pay on 44, 42 and 40 hours, today's week marked", async () => {
    const month = visibleText(await render("pt-BR", "3000-a-month"));
    for (const hour of ["13,64", "14,29", "15,00", "21,43"])
      expect(month).toContain(`R$\u00a0${hour}`);
    expect(month).toContain("42 horas (a partir de 16/12/2026) regra atual");
    expect(month).toContain(
      "Um salário de R$\u00a03.000 por mês dá R$\u00a014,29 por hora pela CLT, com jornada de 42 horas semanais (divisor 210).",
    );
    // An hour's pay by the month: R$ 25 × 220, 210 and 200.
    const hour = visibleText(await render("pt-BR", "25-an-hour"));
    for (const pay of ["5.500", "5.250", "5.000"]) expect(hour).toContain(`R$\u00a0${pay}`);
    // The existing rows stay, on 40 hours for 52 weeks.
    expect(hour).toContain("Por mês R$\u00a04.333");
    const html = await render("pt-BR", "3000-a-month");
    expect(html).toContain("<option value=210 selected>");
    expect(html).toMatch(/data-c="[^"]*\{divisor\}[^"]*\|[^"]*\{divisor\}[^"]*"/);
    expect(html).toContain("<a href=jornada-42-horas>");
    // The salário líquido of R$ 3.000 with no dependents: INSS R$ 248,60, no income tax (src/lib/pay/br-net.ts).
    expect(month).toContain(
      "Salário bruto R$\u00a03.000,00 INSS R$\u00a0248,60 Imposto de renda (IRRF) R$\u00a00,00 Salário líquido R$\u00a02.751,40",
    );
    expect(html).toContain("<a href=calculadora-salario-liquido>");
    expect(visibleText(await render("pt-BR", "25-an-hour"))).not.toContain("Salário líquido");
    // A month's page is in its own language alone: its canonical, no hreflang.
    const tags = headTags(html);
    expect(tags).toContainEqual([
      "canonical",
      `${ORIGIN}/pt-br/salary-to-hourly-calculator/3000-a-month`,
    ]);
    expect(tags.some(([name]) => name?.startsWith("alternate:"))).toBe(false);
    expect(visibleText(await render("es", "25-an-hour"))).not.toContain("CLT");
  });

  it("writes Spanish amounts as Spain does and splits a year into 14 payments", async () => {
    const es = visibleText(await render("es", "30000-a-year"));
    expect(es).toContain("Al mes, en 14 pagas 2.143\u00a0€");
    expect(es).toContain(
      "30.000\u00a0€ brutos al año son 2.500\u00a0€ al mes en 12 pagas o 2.143\u00a0€ en 14 pagas, y 14,42\u00a0€ la hora.",
    );
    expect(money(1500.5, "es")).toBe("1.500,50\u00a0€");
    expect(money(20_000, "es")).toBe("20.000\u00a0€");
    const html = await render("es", "30000-a-year");
    expect(html).toContain("<input name=a placeholder=30.000 value=30.000>");
    expect(html).toContain("data-p=");
    // The sueldo neto of 30.000 € with no children (src/lib/pay/es-net.ts), linking the calculator.
    expect(es).toContain(
      "Seguridad Social 1.950,00\u00a0€ Retención de IRPF 4.926,00\u00a0€ Sueldo neto anual 23.124,00\u00a0€ Neto al mes (14 pagas) 1.651,71\u00a0€",
    );
    expect(html).toContain("<a href=calculadora-sueldo-neto>");
    expect(visibleText(await render("es", "25-an-hour"))).not.toContain("Sueldo neto");
  });

  it("carries the calculator's words and the analytics route in the HTML", async () => {
    const html = await render("es", "48000-a-year");
    expect(html).toMatch(
      /<body class=site-v2 data-r="\/\[lang\]\/salary-to-hourly-calculator\/\[amount\]">/,
    );
    expect(html).toMatch(
      /<form data-e="[^"]+" data-i="[^"]+" data-n="[^"]*\{hours\}[^"]*\{weeks\}[^"]*"( data-p="[^"]+")?>/,
    );
    expect(html).toContain(`<script type=module src=${TEST_ASSETS.calc}></script>`);
    expect(html).toContain('<img src=/brand/otto-sensei-mark.svg alt="" width=36 height=36>');
    expect(html).toMatch(/<html lang=es>/);
  });

  it("adds US take-home pay after federal tax, and wider links, to English pages alone", async () => {
    const html = await render("en", "25-an-hour");
    const text = visibleText(html);
    // $52,000 less $4,060 income tax, $3,224 Social Security and $754 Medicare (src/lib/pay/us-tax.test.ts).
    expect(text).toContain("Take-home a year $43,962");
    expect(text).toContain("Take-home a month $3,664");
    expect(text).toContain("Take-home every two weeks $1,691");
    expect(text).toContain("State and local tax are not taken off.");
    expect(text).toContain("Texas, Washington and Wyoming.");
    expect(headTags(html)).toContainEqual([
      "description",
      "$25 an hour is $52,000 a year, or $4,333 a month, before tax. After federal taxes a single filer takes home about $43,962 a year ($3,664 a month).",
    ]);
    expect(html).toContain("<a href=52000-a-year>$52,000 a year is how much an hour?</a>");
    expect(html).toContain("<a href=30-an-hour>");
    expect(html).toContain("<a href=100-an-hour>");
    const yearly = await render("en", "52000-a-year");
    expect(yearly).toContain("<a href=25-an-hour>$25 an hour is how much a year?</a>");
    // Over the Social Security wage base and the Additional Medicare Tax threshold.
    const top = visibleText(await render("en", "500000-a-year"));
    expect(top).toContain("Social Security (6.2% of the first $184,500) $11,439");
    expect(top).toContain("Medicare (1.45%, and 0.9% over $200,000) $9,950");
    for (const locale of ["es", "pt-BR", "fr", "de"] as const) {
      const other = await render(locale, "25-an-hour");
      expect(other, locale).not.toContain("Take-home");
      expect(other, locale).not.toContain("<h3>");
    }
  });

  it("stays in its byte budget: English 9.7 KB (its take-home section and the board's bar), Spanish 9.25 KB (its sueldo neto line), Brazil 10.4 KB (its CLT table), French 8.85 KB, German 8.6 KB", async () => {
    const budget: Record<Locale, number> = {
      en: 9700,
      es: 9250,
      "pt-BR": 10400,
      fr: 8850,
      de: 8600,
    };
    for (const locale of ENABLED_LOCALES) {
      let largest = 0;
      for (const amount of payAmountsFor(locale)) {
        const html = await renderSalaryAmount(locale, amount, TEST_ASSETS, ON);
        largest = Math.max(largest, Buffer.byteLength(html));
      }
      expect(largest, locale).toBeLessThanOrEqual(budget[locale]);
    }
  });

  it("links only to pages that exist, across every page in every language", async () => {
    const lean = new Set([
      ...ENABLED_LOCALES.flatMap((locale) =>
        payAmountsFor(locale).map((amount) => localizedPath(locale, payAmountPath(amount.slug))),
      ),
      localizedPath("pt-BR", payAmountPath("jornada-42-horas")),
      localizedPath("pt-BR", payAmountPath("calculadora-salario-liquido")),
      localizedPath("es", payAmountPath("calculadora-sueldo-neto")),
    ]);
    const app = new Set([
      ...ENABLED_LOCALES.flatMap((locale) => PAGE_KEYS.map((key) => localizedPath(locale, key))),
      ROUTES.studio,
      ROUTES.dashboard,
      ROUTES.dashboardJobs,
    ]);
    const broken = new Set<string>();
    let links = 0;
    for (const locale of ENABLED_LOCALES) {
      for (const amount of payAmountsFor(locale)) {
        const page = new URL(localizedPath(locale, payAmountPath(amount.slug)), ORIGIN);
        const html = await renderSalaryAmount(locale, amount, TEST_ASSETS, ON);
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
