import { gzipSync } from "node:zlib";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { planCards, type PlanViewer } from "@/app/[lang]/(marketing)/_components/plan-ctas";
import { ROUTES, upgradeHref } from "@/components/site/routes";
import type { BillingInterval, PaidPlanId } from "@/config/plans";
import { ENABLED_LOCALES, localeSegment, type Locale } from "@/i18n/config";
import { formatFor } from "@/i18n/intl";
import { loadMessages } from "@/i18n/messages";
import { localizedPath, PAGE_KEYS } from "@/i18n/pages";
import { resetEnvForTests } from "@/lib/env";
import type { MeResponse } from "@/lib/api/types";
import { TEST_ASSETS } from "../assets";
import { plansView, viewerOf } from "../client/pricing";
import live from "../fixtures/live-pricing.json";
import { isLeanPath } from "../paths";
import { pricingWords } from "../pricing-build";
import { decode, DROPPED, headTags, ORIGIN, siteLinks, visibleText, words } from "../testing";
import {
  PRICING_IDS,
  pricingPageFor,
  pricingRoute,
  renderPricing,
  type PricingData,
} from "./pricing";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

const OFFER: Record<PaidPlanId, BillingInterval[]> = {
  pro: ["month", "year"],
  max: ["month", "year"],
};
// What the live pages (2026-12-13) were printed from: both periods on sale, the $1 trial, credit, the day's counts.
const DATA: PricingData = { offer: OFFER, trial: true, credit: true, jobCounts: live.jobCounts };
const render = (locale: Locale, data: PricingData = DATA) =>
  renderPricing(locale, data, TEST_ASSETS);

type LivePage = { path: string; head: string[][]; text: string; links: string[] };
const page = (locale: Locale) => live[locale] as LivePage;

// Every href in a piece of HTML, as the browser reads it.
const hrefsIn = (html: string) =>
  [...html.matchAll(/\shref=("[^"]*"|[^\s>]+)/g)].map(([, href = ""]) =>
    decode(href.replace(/^"|"$/g, "")),
  );

// The body's links in order, as the live pages were read (src/lean/fixtures/live-pricing.json).
const bodyLinks = (html: string) =>
  [...html.slice(html.indexOf("<body")).matchAll(/<a\b[^>]*?\shref=("[^"]*"|[^\s>]+)/g)].map(
    ([, href = ""]) => decode(href.replace(/^"|"$/g, "")),
  );

describe("the lean pricing page", () => {
  it("prints the live page's head tags, less the ones the App Router dropped", async () => {
    for (const locale of ENABLED_LOCALES) {
      const expected = page(locale).head.filter(([name]) => !DROPPED.has(name ?? ""));
      expect(headTags(await render(locale)).sort(), locale).toEqual(expected.sort());
    }
  });

  it("keeps the live page's JSON-LD: the web app and its offers, nothing else", async () => {
    const html = await render("en");
    const nodes = [...html.matchAll(/<script type=application\/ld\+json>(.*?)<\/script>/g)].map(
      ([, data]) => JSON.parse(data!) as { "@type": string; offers: unknown },
    );
    expect(nodes.map((node) => node["@type"])).toEqual(["WebApplication"]);
    expect(nodes[0]?.offers).toEqual(live.offers);
    expect(html).not.toContain("__next_f");
  });

  // Words the live page had that the Free plan's 2026-12 limits (2 tailored versions, tracking like Pro) retired.
  const RETIRED: Record<(typeof ENABLED_LOCALES)[number], ReadonlySet<string>> = {
    en: new Set([
      "applications,",
      "reminder",
      "reminder.",
      "tracking",
      "one),",
      "Fix",
      "Resumes,",
      "counted:",
    ]),
    es: new Set(["recordatorio", "recordatorio.", "una),", "Corrige", "Currículums,"]),
    "pt-BR": new Set([
      "lembrete",
      "acompanhada",
      "respectivo",
      "lembrete.",
      "acompanhar",
      "um),",
      "Ajuste",
      "Currículos,",
    ]),
    fr: new Set([
      "rappel",
      "suivie",
      "rappel.",
      "maximum",
      "une),",
      "Corrige",
      "comprises\u00a0:",
      "d'Otto",
    ]),
    de: new Set([
      "einer",
      "Erinnerung",
      "Bewerbung",
      "Erinnerung.",
      "Verfolgen",
      "eine),",
      "Verbessere",
      "Zeile",
    ]),
  };

  it("keeps every visible word of the live page, in every language (the menu's label is its aria-label now)", async () => {
    const missing: Record<string, string[]> = {};
    for (const locale of ENABLED_LOCALES) {
      const html = await render(locale);
      const labels = [...html.matchAll(/<button aria-label="?([^">]+)/g)].map(([, label]) => label);
      const lean = words(`${visibleText(html)} ${labels.join(" ")}`);
      missing[locale] = [...words(page(locale).text)].filter(
        (word) => !lean.has(word) && !RETIRED[locale].has(word),
      );
    }
    expect(missing).toEqual(Object.fromEntries(ENABLED_LOCALES.map((locale) => [locale, []])));
  });

  it("serves /es/pricing in Spanish, in a Spanish document, linking its own language (was locales.test.tsx)", async () => {
    const html = await render("es");
    expect(html).toMatch(/^<!DOCTYPE html><html lang=es>/);
    expect(html).toContain("Gratis para lo básico.");
    expect(html).toContain("Preguntas sobre facturación");
    expect(html).not.toContain("Billing questions");
    expect(html).toContain("href=/es/privacy");
    expect(html).toContain("href=/studio");
    expect(html).not.toContain("href=/es/studio");
    for (const href of ["/pricing", "/pt-br/pricing", "/fr/pricing", "/de/pricing"]) {
      expect(html).toContain(`href=${href} `);
    }
    expect(headTags(html)).toContainEqual(["canonical", `${ORIGIN}/es/pricing`]);
    expect(headTags(html)).toContainEqual(["alternate:x-default", `${ORIGIN}/pricing`]);
  });

  it("links where the live page links, in the same order", async () => {
    for (const locale of ENABLED_LOCALES) {
      expect(bodyLinks(await render(locale)), locale).toEqual(page(locale).links);
    }
  });

  it("links only to pages that exist", async () => {
    const app = new Set([
      ...ENABLED_LOCALES.flatMap((locale) => PAGE_KEYS.map((key) => localizedPath(locale, key))),
      ROUTES.studio,
      ROUTES.dashboardAccount,
      new URL(upgradeHref("pro"), ORIGIN).pathname,
    ]);
    for (const locale of ENABLED_LOCALES) {
      const url = new URL(localizedPath(locale, ROUTES.pricing), ORIGIN);
      const broken = siteLinks(await render(locale), url)
        .map((link) => link.pathname)
        .filter((path) => !app.has(path) && !path.startsWith("/_next/image"));
      expect(broken, locale).toEqual([]);
    }
  });

  it("names its analytics route and its language, and loads its own script in that language", async () => {
    const html = await render("en");
    expect(html).toMatch(/<body class=site-v2 data-r="\/pricing">/);
    expect(html).toContain(`<script type=module src=${TEST_ASSETS.pricing?.js.en}></script>`);
    const de = await render("de");
    expect(de).toMatch(/<html lang=de>.*data-r="\/\[lang\]\/pricing"/s);
    expect(de).toContain(`src=${TEST_ASSETS.pricing?.js.de}`);
    expect(pricingRoute("fr")).toBe("/[lang]/pricing");
    // The parts its script finds by id.
    for (const id of Object.values(PRICING_IDS)) expect(html).toContain(` id=${id}`);
  });

  it("prints the same bytes for the same day, so an unchanged page never rewrites its cache entry", async () => {
    for (const locale of ENABLED_LOCALES) {
      expect(await render(locale, structuredClone(DATA)), locale).toBe(await render(locale));
    }
  });

  it("stays in its byte budget: English 20 KB, the other languages 22 KB, 6.5 KB gzipped", async () => {
    for (const locale of ENABLED_LOCALES) {
      const html = await render(locale);
      expect(Buffer.byteLength(html), locale).toBeLessThanOrEqual(
        (locale === "en" ? 20 : 22) * 1024,
      );
      expect(gzipSync(html).length, locale).toBeLessThanOrEqual(6.5 * 1024);
    }
  });

  it("drops what is off sale: the period switch with one period, the credit line without credit", async () => {
    const html = await render("en", {
      ...DATA,
      offer: { pro: ["month"], max: ["month"] },
      credit: false,
    });
    expect(html).toMatch(/<fieldset hidden>/);
    expect(html).not.toContain("Run out? Add credit");
    expect(html).not.toContain("What if I run out before my plan renews?");
  });

  it("is a link isLeanPath() claims, so App Router pages link to it with a plain <a>", () => {
    expect(isLeanPath("/pricing")).toBe(true);
    expect(isLeanPath("/es/pricing?code=X#plans")).toBe(true);
    expect(isLeanPath("/pricingx")).toBe(false);
    expect(isLeanPath("/it/pricing")).toBe(false);
  });
});

describe("the pricing route's answer", () => {
  it("renders each published language, and reads its data only then", async () => {
    for (const locale of ENABLED_LOCALES) {
      const load = vi.fn(async () => DATA);
      const answer = await pricingPageFor(localeSegment(locale), load, TEST_ASSETS);
      expect(answer.status, locale).toBe(200);
      expect(load).toHaveBeenCalledOnce();
    }
  });

  it("is the 404 for a language that isn't one, before any read", async () => {
    const load = vi.fn(async () => DATA);
    const answer = await pricingPageFor("it", load, TEST_ASSETS);
    expect(answer.status).toBe(404);
    expect(answer.html).toContain('<meta name=robots content="noindex, follow">');
    expect(load).not.toHaveBeenCalled();
  });
});

type Me = Pick<MeResponse, "user" | "billing">;
const me = (user: Partial<NonNullable<MeResponse["user"]>> | null, billing = {}): Me => ({
  user: user
    ? { id: "u", email: "a@b.c", plan: "free", planInterval: null, planRenewsAt: null, ...user }
    : null,
  billing: { mode: "dodo", offer: OFFER, ...billing },
});

describe("the pricing script's cards", () => {
  const view = async (
    locale: Locale,
    picked: BillingInterval,
    account: Me | null,
    trialOnSale = true,
  ) =>
    plansView({
      words: await pricingWords(locale),
      locale,
      offer: OFFER,
      trialOnSale,
      picked,
      me: account,
    });

  it("prints signed out exactly what the page printed, so nothing moves when it starts", async () => {
    for (const locale of ENABLED_LOCALES) {
      const html = await render(locale);
      const { cards, intervals, closing } = await view(locale, "month", null);
      expect(intervals, locale).toEqual(["month", "year"]);
      for (const card of cards) {
        expect(html, `${locale} ${card.plan}`).toContain(
          `<div class="${card.className}" data-p=${card.plan}>${card.head}`,
        );
        expect(html, `${locale} ${card.plan}`).toContain(card.price);
      }
      expect(html).toContain(`${closing?.label}</a><a class="b g" href=/studio>`);
      expect(hrefsIn(html)).toContain(closing?.href);
    }
  });

  it("asks planCards() with the same rules and words the App Router islands used", async () => {
    const t = await loadMessages("en", "pricing");
    const viewers: [Me | null, PlanViewer | null, boolean][] = [
      [null, null, true],
      [me(null, { trial: false }), null, false],
      [
        me({ plan: "free" }, { trial: true }),
        { plan: "free", interval: null, trialEndsAt: null, cancelScheduled: false },
        true,
      ],
      [
        me(
          { plan: "pro", planInterval: "month", trialEndsAt: Date.UTC(2026, 11, 20) },
          { trial: false },
        ),
        {
          plan: "pro",
          interval: "month",
          trialEndsAt: Date.UTC(2026, 11, 20),
          cancelScheduled: false,
        },
        false,
      ],
      [
        me({ plan: "max", planInterval: "year" }, { cancelScheduled: true }),
        { plan: "max", interval: "year", trialEndsAt: null, cancelScheduled: true },
        false,
      ],
    ];
    for (const [account, viewer, trial] of viewers) {
      expect(viewerOf(account).viewer).toEqual(viewer);
      for (const picked of ["month", "year"] as const) {
        const ours = await view("en", picked, account);
        const theirs = planCards({
          t,
          format: formatFor("en"),
          plans: ["free", "pro", "max"],
          offer: OFFER,
          picked,
          trial: account ? trial : true,
          viewer,
        });
        expect(ours.intervals).toEqual(theirs.intervals);
        for (const card of theirs.cards) {
          const printed = ours.cards.find((entry) => entry.plan === card.plan);
          if (card.cta) {
            expect(hrefsIn(printed?.price ?? "")).toEqual([card.cta.href]);
            expect(printed?.price).toContain(`>${card.cta.label}</a>`);
          }
          for (const note of card.notes) expect(printed?.price).toContain(`<p class=yn>${note}`);
          if (card.badge) expect(printed?.head).toContain(`>${card.badge.label}</span>`);
        }
      }
    }
  });

  it("sells yearly when Yearly is picked, and hides the closing panel once the visitor pays", async () => {
    const yearly = await view("en", "year", null);
    expect(hrefsIn(yearly.cards.find((card) => card.plan === "pro")?.price ?? "")).toEqual([
      upgradeHref("pro", "year"),
    ]);
    const paying = await view("en", "month", me({ plan: "pro", planInterval: "month" }));
    expect(paying.closing).toBeNull();
    expect(paying.cards.find((card) => card.plan === "pro")?.price).toContain(
      `href=${ROUTES.dashboardAccount}`,
    );
  });
});
