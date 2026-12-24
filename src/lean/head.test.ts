import { expect, it } from "vitest";
import type { LeanAssets } from "./assets";
import { headTags } from "./head";
import { asCompanyView, inPagePath } from "./paths";
import { IN_PAGE_PREFETCH_RULES, PREFETCH_RULES } from "./prefetch";

// Node has the browser's URLPattern; lib.dom doesn't type it yet.
declare const URLPattern: new (pattern: string, base: string) => { test(url: string): boolean };

const BASE = "https://otto.test/pricing";
const [all, none] = PREFETCH_RULES.prefetch[0]!.where.and as [
  { href_matches: string },
  { not: { href_matches: string[] } },
];
const matches = (pattern: string, href: string) =>
  new URLPattern(pattern, BASE).test(new URL(href, BASE).href);
const prefetched = (href: string) =>
  matches(all.href_matches, href) && !none.not.href_matches.some((one) => matches(one, href));

it("fetches ahead the site's own plain pages, the app too, never an API, sign-in, a query, a file or another site", () => {
  for (const href of [
    "/",
    "/map",
    "/companies/stripe",
    "/companies/login",
    "/es/startup-jobs/remote",
    "/pt-br",
    "/accountant-jobs",
    "/dashboard",
    "/dashboard/jobs",
    "/studio",
    "/pt-br/studio",
  ])
    expect(prefetched(href), href).toBe(true);
  for (const href of [
    "/api/me",
    "/auth/callback",
    "/account",
    "/login",
    "/es/login",
    "/extension/connect",
    "/?q=nurse",
    "/map?page=2",
    "/company/acme?job=x1",
    "/blog/rss.xml",
    "/startup-hiring-report/data.csv",
    "https://jobs.lever.co/acme",
    "https://data.ottosensei.com/x",
  ])
    expect(prefetched(href), href).toBe(false);
});

const assets = { css: "/a.css", js: "/a.js", font: "/f", title: "/t" } as LeanAssets;
const meta = { metadataBase: new URL(BASE) };

it("leaves the pages a light page shows itself to that page, and keeps the rest: on hover, and in lists on the press", () => {
  const [hover, press] = IN_PAGE_PREFETCH_RULES.prefetch;
  expect([hover!.eagerness, press!.eagerness]).toEqual(["moderate", "conservative"]);
  const was = PREFETCH_RULES.prefetch;
  for (const [at, rule] of [hover!, press!].entries()) {
    expect(rule.where.and.slice(0, -1)).toEqual(was[at]!.where.and);
    const { not } = rule.where.and.at(-1) as { not: { href_matches: string[] } };
    const left = (href: string) => not.href_matches.some((one) => matches(one, href));
    for (const href of ["/", "/es", "/companies", "/pt-br/map", "/map/berlin", "/company/stripe"]) {
      expect(left(href), href).toBe(true);
      const [, lang = "en"] = /^\/(es|pt-br)\b/.exec(href) ?? [];
      expect(inPagePath(href, lang), href).toBe(true);
    }
    for (const href of ["/companies/stripe", "/es/companies/stripe"])
      expect(left(href), href).toBe(true);
    for (const href of ["/companies/a-z/a", "/blog/a", "/salary-to-hourly-calculator", "/login"]) {
      expect(left(href), href).toBe(false);
      expect(inPagePath(href, "en"), href).toBe(false);
    }
  }
  expect(inPagePath("/es/map", "en")).toBe(false);
  expect(asCompanyView("/companies/stripe", "en")).toBe("/company/stripe");
  expect(asCompanyView("/companies/stripe", "pt-BR")).toBe("/pt-br/company/stripe");
  expect(asCompanyView("/es/companies/stripe", "es")).toBe("/es/company/stripe");
  for (const path of ["/companies", "/companies/a-z/a", "/es/companies", "/map/berlin"])
    expect(asCompanyView(path, "en")).toBe(path);
  const html = String(headTags({ meta, assets, inPlace: true }));
  expect(html).toContain(JSON.stringify(JSON.stringify(IN_PAGE_PREFETCH_RULES)));
});

it("prints the font faces apart from the page's own styles", () => {
  const face = '@font-face{font-family:Geist;src:url("/a.woff2")}';
  const html = String(headTags({ meta, assets, style: `a{color:red}${face}b{top:0}` }));
  expect(html).toContain(`<style data-faces="">${face}</style><style>a{color:red}b{top:0}</style>`);
});

it("links the page's own styles when they are a file on the CDN", () => {
  const face = '@font-face{font-family:Geist;src:url("/a.woff2")}';
  const sheet = "https://data.example/_next/lean/l.1.css";
  const html = String(headTags({ meta, assets: { ...assets, sheet }, style: face }));
  expect(html).toContain(face);
  expect(html).toMatch(
    /<link rel="?stylesheet"? href="?https:\/\/data\.example\/_next\/lean\/l\.1\.css/,
  );
});

it("is asked for only where there is a mouse", () => {
  const html = String(headTags({ meta, assets }));
  const [, script] = /<script>(.+?)<\/script>/.exec(html)!;
  const rulesWhen = (hover: boolean) => {
    const added: { type?: string; text?: string }[] = [];
    const document = {
      createElement: () => ({}),
      head: { append: (one: object) => added.push(one) },
    };
    new Function("matchMedia", "document", script!)(() => ({ matches: hover }), document);
    return added;
  };
  expect(rulesWhen(false)).toEqual([]);
  const [rules] = rulesWhen(true);
  expect(rules!.type).toBe("speculationrules");
  expect(JSON.parse(rules!.text!)).toEqual(PREFETCH_RULES);
});
