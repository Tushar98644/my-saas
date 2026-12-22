import { existsSync, readdirSync } from "node:fs";
import type { RouteHas } from "next/dist/lib/load-custom-routes";
import { getPathMatch } from "next/dist/shared/lib/router/utils/path-match";
import {
  matchHas,
  prepareDestination,
} from "next/dist/shared/lib/router/utils/prepare-destination";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { describe, expect, it } from "vitest";
import { ENABLED_LOCALES, localeSegment } from "@/i18n/config";
import { PAY_AMOUNTS } from "@/features/salaries/lib/amounts";
import nextConfig from "../../next.config";
import { config } from "../proxy";
import { isLeanPath } from "./paths";

const ORIGIN = "https://otto.test";
const runsProxy = (url: string) => unstable_doesMiddlewareMatch({ config, url });

type Rule = { source: string; destination: string; has?: RouteHas[]; missing?: RouteHas[] };

// Next's order (proxy.md): next.config's redirects, then the proxy where its matcher runs it, then beforeFiles rewrites.
async function route(url: string): Promise<{ status: number; to: string | null; proxy: boolean }> {
  const { pathname, searchParams } = new URL(url, ORIGIN);
  const query = Object.fromEntries(searchParams);
  const request = { headers: {} } as unknown as Parameters<typeof matchHas>[0];
  const follow = (rule: Rule) => {
    const params = getPathMatch(rule.source, { strict: true })(pathname);
    if (!params || !matchHas(request, query, rule.has, rule.missing)) return null;
    const to = prepareDestination({
      destination: rule.destination,
      params,
      query,
      appendParamsToQuery: false,
    }).parsedDestination;
    const search = new URLSearchParams(to.query as Record<string, string>).toString();
    return `${to.pathname}${search ? `?${search}` : ""}`;
  };
  for (const rule of (await nextConfig.redirects?.()) ?? []) {
    const to = follow(rule);
    if (to) return { status: rule.permanent ? 308 : 307, to, proxy: false };
  }
  if (runsProxy(url)) return { status: 200, to: null, proxy: true };
  const rewrites = await nextConfig.rewrites?.();
  for (const rule of Array.isArray(rewrites) ? [] : (rewrites?.beforeFiles ?? [])) {
    const to = follow(rule);
    if (to) return { status: 200, to, proxy: false };
  }
  return { status: 200, to: null, proxy: false };
}

describe("the tool, about and legal pages", () => {
  // Every page of the folder but /account, which is for the person signed in.
  const pages = readdirSync("src/app/[lang]/(marketing)", { withFileTypes: true })
    .filter(({ name }) => existsSync(`src/app/[lang]/(marketing)/${name}/view.tsx`))
    .map(({ name }) => name)
    .filter((name) => name !== "account");

  it("are served prebuilt in each language with no proxy run, and /en moves for good", async () => {
    expect(pages.length).toBeGreaterThan(15);
    for (const page of pages) {
      const served = { status: 200, proxy: false };
      expect(await route(`/${page}?ref=x`)).toEqual({ ...served, to: `/en/${page}?ref=x` });
      expect(await route(`/fr/${page}`)).toEqual({ ...served, to: null });
      expect(await route(`/en/${page}`)).toEqual({ status: 308, to: `/${page}`, proxy: false });
      expect(runsProxy(`/${page}?code=REDDIT`), page).toBe(true);
      expect(runsProxy(`/fr/${page}?code=REDDIT`), page).toBe(true);
    }
    // Its /en address sets the app's language on the way, so that one still runs.
    expect(await route("/account")).toEqual({ status: 200, to: "/en/account", proxy: false });
    expect(runsProxy("/en/account")).toBe(true);
    expect(runsProxy("/terms/unknown")).toBe(false);
  });
});

describe("the lean salary hub", () => {
  it("is served from its prebuilt file in each language, with no proxy run, a promo code or not", async () => {
    expect(await route("/salary-to-hourly-calculator")).toEqual({
      status: 200,
      to: "/_l/p/en/salary.html",
      proxy: false,
    });
    for (const locale of ENABLED_LOCALES.filter((locale) => locale !== "en")) {
      const segment = localeSegment(locale);
      expect(await route(`/${segment}/salary-to-hourly-calculator?utm_source=x`)).toEqual({
        status: 200,
        to: `/_l/p/${segment}/salary.html?utm_source=x`,
        proxy: false,
      });
    }
    expect(runsProxy("/salary-to-hourly-calculator?code=PRODUCTHUNT")).toBe(false);
    expect(runsProxy("/fr/salary-to-hourly-calculator")).toBe(false);
  });

  it("moves /en/salary-to-hourly-calculator to the unprefixed address for good", async () => {
    expect(await route("/en/salary-to-hourly-calculator")).toEqual({
      status: 308,
      to: "/salary-to-hourly-calculator",
      proxy: false,
    });
    expect((await route("/en/salary-to-hourly-calculator?code=PRODUCTHUNT")).to).toBe(
      "/salary-to-hourly-calculator?code=PRODUCTHUNT",
    );
  });

  it("matches its own address only: a longer name or another language is an unknown address", async () => {
    for (const url of [
      "/salary-to-hourly-calculatorx",
      "/it/salary-to-hourly-calculator",
      "/es/salary-to-hourly-calculator-old",
    ]) {
      expect(await route(url), url).toEqual({ status: 200, to: null, proxy: false });
    }
  });
});

describe("lean salary amount pages", () => {
  it("are served from their prebuilt files at the same addresses, with no proxy run", async () => {
    for (const { slug } of PAY_AMOUNTS) {
      expect(await route(`/salary-to-hourly-calculator/${slug}`), slug).toEqual({
        status: 200,
        to: `/_l/p/en/salary/${slug}.html`,
        proxy: false,
      });
    }
    for (const locale of ENABLED_LOCALES.filter((locale) => locale !== "en")) {
      const segment = localeSegment(locale);
      expect(
        await route(`/${segment}/salary-to-hourly-calculator/48000-a-year?utm_source=x`),
      ).toEqual({
        status: 200,
        to: `/_l/p/${segment}/salary/48000-a-year.html?utm_source=x`,
        proxy: false,
      });
    }
  });

  it("serve a month's pay and Brazil's 42-hour week guide and net pay calculator from their files the same way", async () => {
    for (const slug of [
      "3000-a-month",
      "jornada-42-horas",
      "calculadora-salario-liquido",
      "calculadora-rescisao",
      "calculadora-ferias",
      "calculadora-hora-extra",
      "calculadora-fgts",
      "calculadora-decimo-terceiro",
    ]) {
      expect(await route(`/pt-br/salary-to-hourly-calculator/${slug}`), slug).toEqual({
        status: 200,
        to: `/_l/p/pt-br/salary/${slug}.html`,
        proxy: false,
      });
    }
  });

  it("serve Spain's and Mexico's net pay calculators from their Spanish files", async () => {
    for (const slug of [
      "calculadora-sueldo-neto",
      "calculadora-sueldo-neto-mexico",
      "calculadora-finiquito-mexico",
      "calculadora-aguinaldo-mexico",
    ]) {
      expect(await route(`/es/salary-to-hourly-calculator/${slug}`), slug).toEqual({
        status: 200,
        to: `/_l/p/es/salary/${slug}.html`,
        proxy: false,
      });
    }
  });

  it("move /en/… to the unprefixed address for good, a promo code with them", async () => {
    expect(await route("/en/salary-to-hourly-calculator/25-an-hour")).toEqual({
      status: 308,
      to: "/salary-to-hourly-calculator/25-an-hour",
      proxy: false,
    });
    expect((await route("/en/salary-to-hourly-calculator/25-an-hour?code=PRODUCTHUNT")).to).toBe(
      "/salary-to-hourly-calculator/25-an-hour?code=PRODUCTHUNT",
    );
    // The shared script keeps the code (src/lean/client/a.ts), so the proxy needn't run for it.
    expect(runsProxy("/salary-to-hourly-calculator/25-an-hour?code=PRODUCTHUNT")).toBe(false);
  });

  it("map an unknown amount to a file that isn't there (the 404), and leave other addresses alone", async () => {
    expect((await route("/salary-to-hourly-calculator/48001-a-year")).to).toBe(
      "/_l/p/en/salary/48001-a-year.html",
    );
    expect(PAY_AMOUNTS.some(({ slug }) => slug === "48001-a-year")).toBe(false);
    for (const url of [
      "/it/salary-to-hourly-calculator/48000-a-year",
      "/salary-to-hourly-calculatorx/48000-a-year",
    ]) {
      expect(await route(url), url).toEqual({ status: 200, to: null, proxy: false });
    }
  });

  it("keep the proxy off their assets, and mark their files noindex when asked for directly", async () => {
    for (const url of [
      "/_l/a/s.12345678.css",
      "/_l/a/a.abc.js",
      "/_l/p/en/salary/25-an-hour.html",
    ]) {
      expect(runsProxy(url), url).toBe(false);
    }
    const headers = (await nextConfig.headers?.()) ?? [];
    const of = (path: string) =>
      headers
        .filter((rule) => getPathMatch(rule.source, { strict: true })(path))
        .flatMap((rule) => rule.headers);
    expect(of("/_l/p/en/salary/25-an-hour.html")).toContainEqual({
      key: "X-Robots-Tag",
      value: "noindex",
    });
    expect(of("/salary-to-hourly-calculator/25-an-hour")).not.toContainEqual(
      expect.objectContaining({ key: "X-Robots-Tag" }),
    );
    expect(of("/_l/a/s.12345678.css")).toContainEqual({
      key: "Cache-Control",
      value: "public, max-age=31536000, immutable",
    });
  });

  it("give Vercel's router the same targets (routing-utils, as Next's adapter converts them)", async () => {
    const { convertRedirects, convertRewrites } = (await import(
      // @ts-expect-error: Next's bundled copy ships no types.
      "next/dist/compiled/@vercel/routing-utils/superstatic.js"
    )) as {
      convertRedirects: (rules: unknown[], code: number) => VercelRoute[];
      convertRewrites: (rules: unknown[], keys: string[]) => VercelRoute[];
    };
    type VercelRoute = { src: string; dest?: string; headers?: { Location?: string } };
    const ours = (rule: { source: string }) => rule.source.includes("salary-to-hourly-calculator");
    const rewrites = await nextConfig.rewrites?.();
    const routes = [
      ...convertRedirects(((await nextConfig.redirects?.()) ?? []).filter(ours), 308),
      ...convertRewrites(
        (Array.isArray(rewrites) ? [] : (rewrites?.beforeFiles ?? [])).filter(ours),
        ["nextInternalLocale"],
      ),
    ];
    const target = (path: string) => {
      for (const route of routes) {
        const match = new RegExp(route.src, "i").exec(path);
        const to = route.dest ?? route.headers?.Location;
        if (match && to) return to.replace(/\$(\d+)/g, (_, i: string) => match[Number(i)] ?? "");
      }
      return null;
    };
    expect(target("/salary-to-hourly-calculator/25-an-hour")).toMatch(
      /^\/_l\/p\/en\/salary\/25-an-hour\.html/,
    );
    expect(target("/pt-br/salary-to-hourly-calculator/60000-a-year")).toMatch(
      /^\/_l\/p\/pt-br\/salary\/60000-a-year\.html/,
    );
    expect(target("/en/salary-to-hourly-calculator/60000-a-year")).toMatch(
      /^\/salary-to-hourly-calculator\/60000-a-year/,
    );
    expect(target("/salary-to-hourly-calculator")).toMatch(/^\/_l\/p\/en\/salary\.html/);
    expect(target("/de/salary-to-hourly-calculator")).toMatch(/^\/_l\/p\/de\/salary\.html/);
    expect(target("/en/salary-to-hourly-calculator")).toMatch(/^\/salary-to-hourly-calculator$/);
    expect(target("/salary-to-hourly-calculatorx")).toBeNull();
  });

  it("are the only paths isLeanPath() claims", () => {
    expect(isLeanPath("/salary-to-hourly-calculator/25-an-hour")).toBe(true);
    expect(isLeanPath("/es/salary-to-hourly-calculator/60000-a-year?x=1#y")).toBe(true);
    expect(isLeanPath("/salary-to-hourly-calculator")).toBe(true);
    expect(isLeanPath("/pt-br/salary-to-hourly-calculator?ref=x")).toBe(true);
    expect(isLeanPath("/salary-to-hourly-calculatorx")).toBe(false);
    expect(isLeanPath("/it/salary-to-hourly-calculator")).toBe(false);
    expect(isLeanPath("/salary-to-hourly-calculator/abc")).toBe(false);
    expect(isLeanPath("https://example.com/salary-to-hourly-calculator/25-an-hour")).toBe(false);
  });
});

describe("the job board's pages", () => {
  it("are plain links in any language, and no longer name is", () => {
    for (const path of ["", "/map", "/map/london", "/company/acme", "/salaries", "/pricing"]) {
      for (const prefix of ["", "/en", "/pt-br"]) {
        expect(isLeanPath(`${prefix}${path}` || "/"), `${prefix}${path}`).toBe(true);
      }
    }
    for (const path of [
      "/chrome-extension?ref=x",
      "/free-tools#mcp",
      "/login",
      "/account",
      "/terms",
    ]) {
      expect(isLeanPath(path), path).toBe(true);
    }
    for (const path of ["/pricingx", "/map/london/x", "/it/pricing", "/studio", "/dashboard"]) {
      expect(isLeanPath(path), path).toBe(false);
    }
  });
});

describe("the lean guide pages (resume examples, blog, comparisons, ATS guides)", () => {
  const ROUTES = ["/resume-examples", "/blog", "/compare", "/ats"];

  it("are served from their prebuilt files in each language, hubs and pages, with no proxy run", async () => {
    for (const hub of ROUTES) {
      expect(await route(hub), hub).toEqual({
        status: 200,
        to: `/_l/p/en${hub}.html`,
        proxy: false,
      });
      expect(await route(`${hub}/some-page-2?utm_source=x`), hub).toEqual({
        status: 200,
        to: `/_l/p/en${hub}/some-page-2.html?utm_source=x`,
        proxy: false,
      });
      for (const locale of ENABLED_LOCALES.filter((locale) => locale !== "en")) {
        const segment = localeSegment(locale);
        expect(await route(`/${segment}${hub}`)).toEqual({
          status: 200,
          to: `/_l/p/${segment}${hub}.html`,
          proxy: false,
        });
        expect((await route(`/${segment}${hub}/workday?code=LAUNCH`)).to).toBe(
          `/_l/p/${segment}${hub}/workday.html?code=LAUNCH`,
        );
      }
      expect(isLeanPath(`${hub}/workday`)).toBe(true);
      expect(isLeanPath(`/fr${hub}?ref=x`)).toBe(true);
    }
  });

  it("move /en/… to the unprefixed address for good, the query with them", async () => {
    expect(await route("/en/blog")).toEqual({ status: 308, to: "/blog", proxy: false });
    expect(await route("/en/ats/workday?code=LAUNCH")).toEqual({
      status: 308,
      to: "/ats/workday?code=LAUNCH",
      proxy: false,
    });
  });

  it("leave the feed, other names and deeper addresses alone", async () => {
    expect(await route("/blog/rss.xml")).toEqual({ status: 200, to: null, proxy: false });
    expect(await route("/blogx")).toEqual({ status: 200, to: null, proxy: false });
    expect((await route("/compare/a/b")).to).toBeNull();
    // Matching ignores case, so a capitalised name asks for a file that isn't there: a 404, as live.
    expect((await route("/resume-examples/Software-Engineer")).to).toBe(
      "/_l/p/en/resume-examples/Software-Engineer.html",
    );
    expect(isLeanPath("/blog/rss.xml")).toBe(false);
    expect(isLeanPath("/compare/a/b")).toBe(false);
    expect(isLeanPath("/atsx")).toBe(false);
  });
});
