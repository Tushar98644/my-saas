import { expect, it } from "vitest";
import type { LeanAssets } from "./assets";
import { headTags, PREFETCH_RULES } from "./head";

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

it("fetches ahead the site's own plain pages, never an API, the app, sign-in, a query, a file or another site", () => {
  for (const href of [
    "/",
    "/map",
    "/companies/stripe",
    "/companies/login",
    "/es/startup-jobs/remote",
    "/pt-br",
    "/accountant-jobs",
  ])
    expect(prefetched(href), href).toBe(true);
  for (const href of [
    "/api/me",
    "/auth/callback",
    "/dashboard",
    "/dashboard/jobs",
    "/studio",
    "/account",
    "/login",
    "/es/login",
    "/pt-br/studio",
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

it("is asked for only where there is a mouse", () => {
  const assets = { css: "/a.css", js: "/a.js", font: "/f", title: "/t" } as LeanAssets;
  const html = String(headTags({ meta: { metadataBase: new URL(BASE) }, assets }));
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
