import { describe, expect, it } from "vitest";
import { complaints, isBroken, limitOf, PAGE_LIMIT, PAGE_LIMITS, weighPage } from "./page-limits";

const CDN = "https://data.ottosensei.com/_next";
const own = (html: string) => weighPage("/about", html, "www.ottosensei.com").own;

describe("limitOf", () => {
  it("is one limit for a page in every language", () => {
    for (const lang of ["", "/es", "/pt-br", "/fr", "/de"]) {
      expect(limitOf(`${lang}/`)).toBe(limitOf("/"));
      expect(limitOf(`${lang}/map`)).toBe(limitOf("/map"));
    }
    expect(limitOf("/fr")).toBe(limitOf("/"));
  });

  it("is the default for a page the table doesn't name", () => {
    expect(limitOf("/blog/workday-application-status")).toBe(PAGE_LIMIT);
    expect(limitOf("/map/berlin")).toBe(PAGE_LIMIT);
    expect(limitOf("/free-tools")).toBe(PAGE_LIMIT);
  });

  it("never lets a page past 250 KB", () => {
    for (const [, kb] of PAGE_LIMITS) expect(kb).toBeLessThanOrEqual(250);
  });
});

describe("weighPage", () => {
  it("finds every kind of file a page loads from our own site, with quotes or without", () => {
    expect(
      own(`<script type=module src=/_l/a/a.js></script>
        <link rel="stylesheet" href="/_l/a/l.css"><link rel=modulepreload href=/_l/a/b.js>
        <link as="font" rel="preload" href='https://www.ottosensei.com/f.woff2' crossorigin>
        <img src="https://ottosensei.com/brand/a.png" alt="">
        <style>@font-face{font-family:G;src:url("/_l/a/g.woff2")format("woff2")}</style>`),
    ).toEqual([
      "/_l/a/a.js",
      "/_l/a/l.css",
      "/_l/a/b.js",
      "https://www.ottosensei.com/f.woff2",
      "https://ottosensei.com/brand/a.png",
      "/_l/a/g.woff2",
    ]);
  });

  it("leaves alone what costs no request of ours, or none when the page opens", () => {
    expect(
      own(`<!-- <script src="/old.js"></script> --><script src="${CDN}/lean/a.js"></script>
        <link rel="canonical" href="https://www.ottosensei.com/about"><link rel=apple-touch-icon href=/apple-icon>
        <link rel="preload" href="${CDN}/lean/g.woff2"><a href="/jobs">Jobs</a>
        <img src="data:image/svg+xml,<svg><image href='/a.png'/></svg>"><img loading=lazy src=/late.png>
        <img src="//cdn.example.com/a.png">
        <script type="application/json">{"html":"<img src=/in-the-data.png>"}</script>
        <style>.a{background:url(/shown-by-some.svg)}@font-face{src:url(${CDN}/g.woff2)}</style>`),
    ).toEqual([]);
  });

  it("weighs bytes, not letters", () => {
    expect(weighPage("/about", "é".repeat(1024), "x.com").kb).toBe(2);
  });
});

describe("complaints", () => {
  const page = (address: string, kb: number) =>
    weighPage(address, "x".repeat(kb * 1024), "www.ottosensei.com");

  it("says nothing of pages within their limits", () => {
    expect(complaints([page("/", limitOf("/")), page("/about", PAGE_LIMIT)])).toEqual([]);
  });

  it("names each broken page with its size, its limit and the file, the heaviest first", () => {
    const loads = weighPage("/fr/map", `<img src="/a.png"><img src="/a.png">`, "x.com");
    expect(isBroken(loads)).toBe(true);
    expect(complaints([loads, page("/about", PAGE_LIMIT + 1), page("/es", 400)])).toEqual([
      `/es is 400 KB, and its limit is ${limitOf("/")} KB`,
      `/about is ${PAGE_LIMIT + 1} KB, and its limit is ${PAGE_LIMIT} KB`,
      "/fr/map loads /a.png from our own site",
    ]);
  });

  it("stays readable when every page breaks", () => {
    const five = [1, 2, 3, 4, 5].map((n) => `<img src=/${n}.png>`).join("");
    expect(complaints([weighPage("/", five, "x.com")])).toEqual([
      "/ loads /1.png, /2.png, /3.png and 2 more files from our own site",
    ]);
    const lines = complaints(Array.from({ length: 1_000 }, (_, i) => page(`/blog/${i}`, 151)));
    expect(lines).toHaveLength(21);
    expect(lines.at(-1)).toBe("and 980 more pages");
  });
});
