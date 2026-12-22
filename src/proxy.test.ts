import type { createServerClient } from "@supabase/ssr";
import type { RouteHas } from "next/dist/lib/load-custom-routes";
import { getPathMatch } from "next/dist/shared/lib/router/utils/path-match";
import {
  matchHas,
  prepareDestination,
} from "next/dist/shared/lib/router/utils/prepare-destination";
import { unstable_doesMiddlewareMatch } from "next/experimental/testing/server";
import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ENABLED_LOCALES, localeSegment } from "@/i18n/config";
import { PROMO_PARAM } from "@/features/billing/lib/promo-code";
import { resetEnvForTests } from "@/lib/env";
import { REQUEST_PATH_HEADER } from "@/lib/request-path";
import nextConfig from "../next.config";
import { config, proxy } from "./proxy";

type ServerClientOptions = Parameters<typeof createServerClient>[2];

const supabase = vi.hoisted(() => ({
  created: 0,
  claims: null as { sub: string } | null,
  refreshTo: null as string | null,
}));

vi.mock("@supabase/ssr", () => ({
  createServerClient: (_url: string, _key: string, options: ServerClientOptions) => {
    supabase.created += 1;
    return {
      auth: {
        async getClaims() {
          if (supabase.refreshTo && "getAll" in options.cookies) {
            await options.cookies.setAll?.(
              [
                {
                  name: COOKIE,
                  value: supabase.refreshTo,
                  options: { path: "/", httpOnly: true, maxAge: 3600 },
                },
              ],
              {
                "Cache-Control": "private, no-cache, no-store, must-revalidate, max-age=0",
                Expires: "0",
              },
            );
          }
          return supabase.claims
            ? { data: { claims: supabase.claims }, error: null }
            : { data: null, error: new Error("invalid JWT") };
        },
      },
    };
  },
}));

const COOKIE = "sb-abcdefgh-auth-token";

function visit(path: string, cookie?: string) {
  return new NextRequest(`https://otto.test${path}`, { headers: cookie ? { cookie } : {} });
}

beforeEach(() => {
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://abcdefgh.supabase.co");
  vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");
  resetEnvForTests();
  supabase.created = 0;
  supabase.claims = { sub: "6f1c1b7e-8a3c-4c39-9a51-8f4c6b0f2d11" };
  supabase.refreshTo = null;
});

afterEach(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

describe("proxy", () => {
  it("shows everyone the home page, signed in or not", async () => {
    for (const cookie of [undefined, "otto_did=device", `${COOKIE}=token`, `${COOKIE}=expired`]) {
      supabase.claims = cookie?.endsWith("token") ? { sub: "user" } : null;
      const res = await proxy(visit("/", cookie));
      expect(res.headers.get("location"), cookie).toBeNull();
    }
  });

  it("does nothing while Supabase isn't configured", async () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    resetEnvForTests();
    const res = await proxy(visit("/dashboard", `${COOKIE}=token`));
    expect(res.headers.get("location")).toBeNull();
    expect(supabase.created).toBe(0);
  });

  it("passes a refreshed session to this request and to the browser, never to a shared cache", async () => {
    supabase.refreshTo = "fresh";
    const res = await proxy(visit("/dashboard/jobs", `${COOKIE}=stale`));
    expect(res.headers.get("location")).toBeNull();
    expect(res.cookies.get(COOKIE)).toMatchObject({ value: "fresh", httpOnly: true });
    expect(res.headers.get("cache-control")).toContain("no-store");
    expect(res.headers.get("x-middleware-request-cookie")).toContain(`${COOKIE}=fresh`);
  });

  it("tells the dashboard layout which page was asked for, whatever the browser sent", async () => {
    const asked = (cookie?: string) => {
      const req = visit("/dashboard/jobs?resume=r1", cookie);
      req.headers.set(REQUEST_PATH_HEADER, "/somewhere-else");
      return proxy(req);
    };
    const header = `x-middleware-request-${REQUEST_PATH_HEADER}`;
    expect((await asked(`${COOKIE}=token`)).headers.get(header)).toBe("/dashboard/jobs?resume=r1");
    supabase.claims = null;
    expect((await asked(`${COOKIE}=expired`)).headers.get(header)).toBe(
      "/dashboard/jobs?resume=r1",
    );
    supabase.refreshTo = "fresh";
    supabase.claims = { sub: "6f1c1b7e-8a3c-4c39-9a51-8f4c6b0f2d11" };
    const refreshed = await asked(`${COOKIE}=stale`);
    expect(refreshed.headers.get(header)).toBe("/dashboard/jobs?resume=r1");
    expect(refreshed.cookies.get(COOKIE)?.value).toBe("fresh");
  });

  it("sends a visitor with no session cookie from the dashboard straight to sign-in", async () => {
    for (const cookie of [undefined, "otto_did=device", `${COOKIE}-code-verifier=v`]) {
      const res = await proxy(visit("/dashboard/jobs?resume=r1", cookie));
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe(
        "https://otto.test/login?next=%2Fdashboard%2Fjobs%3Fresume%3Dr1",
      );
    }
    expect(supabase.created).toBe(0);
    const outside = await proxy(visit("/dashboardish"));
    expect(outside.headers.get("location")).toBeNull();
  });

  it("tells the layout the same with dev sign-in", async () => {
    vi.stubEnv("NODE_ENV", "development");
    resetEnvForTests();
    const res = await proxy(visit("/dashboard/applications", "otto_dev_session=token"));
    expect(res.headers.get(`x-middleware-request-${REQUEST_PATH_HEADER}`)).toBe(
      "/dashboard/applications",
    );
    expect(supabase.created).toBe(0);
  });

  it("serves /login's heading for where the visitor was going from that heading's static page", async () => {
    const rewrite = "x-middleware-rewrite";
    const jobs = await proxy(visit("/login?next=%2Fdashboard%2Fjobs"));
    expect(jobs.headers.get(rewrite)).toBe(
      "https://otto.test/en/login/jobs?next=%2Fdashboard%2Fjobs",
    );
    expect(jobs.headers.get("location")).toBeNull();
    const upgrade = await proxy(
      visit(`/login?next=${encodeURIComponent("/account?upgrade=1&plan=max")}`),
    );
    expect(upgrade.headers.get(rewrite)).toMatch(/^https:\/\/otto\.test\/en\/login\/upgrade\?/);
    for (const path of [
      "/login",
      "/login?next=%2Fdashboard",
      "/login?next=https%3A%2F%2Fevil.example%2Fdashboard%2Fjobs",
    ]) {
      expect((await proxy(visit(path))).headers.get(rewrite), path).toBe(
        `https://otto.test/en${path}`,
      );
    }
    expect((await proxy(visit("/pricing?next=%2Fdashboard%2Fjobs"))).headers.get(rewrite)).toBe(
      "https://otto.test/en/pricing?next=%2Fdashboard%2Fjobs",
    );
  });

  it("never waits for Supabase before a page that is a kept file, signed in or not", async () => {
    for (const path of ["/login?next=%2Fdashboard%2Fjobs", "/studio", "/account", "/?code=REDDIT"])
      await proxy(visit(path, `${COOKIE}=stale`));
    expect(supabase.created).toBe(0);
  });

  it("keeps a ?code= link's launch code for checkout, on the same address", async () => {
    const res = await proxy(visit("/pricing?code=producthunt"));
    expect(res.headers.get("location")).toBeNull();
    expect(res.cookies.get("otto_promo")?.value).toBe("PRODUCTHUNT");
    const home = await proxy(visit("/?code=REDDIT", `${COOKIE}=token`));
    expect(home.headers.get("location")).toBeNull();
    expect(home.cookies.get("otto_promo")?.value).toBe("REDDIT");
    expect((await proxy(visit("/pricing"))).cookies.get("otto_promo")).toBeUndefined();
  });

  it("runs on the app and sign-in, not on kept pages, assets, API routes or unknown addresses", () => {
    const runsOn = (url: string) => unstable_doesMiddlewareMatch({ config, url });
    for (const url of [
      "/dashboard",
      "/dashboard/jobs",
      "/dashboard/applications",
      "/login?next=%2Fstudio",
      "/de/studio?step=fix",
      "/en/account",
      "/studio?code=REDDIT",
      "/login?code=REDDIT",
      "/extension/connect",
      "/de/dashboard/jobs",
      "/en/login",
      "/dashboard/jobs.rsc",
      "/resume-checker?code=REDDIT",
    ]) {
      expect(runsOn(url), url).toBe(true);
    }
    for (const url of [
      "/studio?step=fix",
      "/studio.rsc",
      "/account?upgrade=1",
      "/login",
      "/auth/callback?code=x",
      "/guides/jobs-board.mp4",
      "/dashboardish",
      "/apiary",
      "/terms/old",
      "/wp-login.php",
      "/api/me",
      "/api/resumes/abc",
      "/api/notifications",
      "/_next/static/chunks/app.js",
      "/_next/image?url=%2Fformats%2Fclassic.png&w=640&q=75",
      "/api/billing/webhook",
      "/api/cron/cleanup",
      "/api/cron/follow-ups",
      "/formats/classic@2x.png",
      "/fonts/pdf/carlito/Carlito-Regular.ttf",
      "/fonts/pdf/tex-gyre-pagella/texgyrepagella-regular.otf",
      "/icon.svg",
      "/apple-icon",
      "/opengraph-image",
      "/robots.txt",
      "/sitemap.xml",
      "/favicon.ico",
      // Lean pages: next.config rewrites and redirects do the proxy's work on the CDN.
      "/companies/stripe",
      "/blog",
      "/pt-br/blog",
      "/privacy",
      "/en/resume-checker",
      "/fr/job-match",
    ]) {
      expect(runsOn(url), url).toBe(false);
    }
  });

  // next.config.ts rewrites them to the English page, as the proxy would.
  it("runs on the studio, /account and /login only when something changes the page", async () => {
    const rules = await nextConfig.rewrites?.();
    const plain = Array.isArray(rules) ? [] : (rules?.beforeFiles ?? []);
    for (const page of ["/studio", "/account", "/login", "/login/jobs"]) {
      expect(unstable_doesMiddlewareMatch({ config, url: page }), page).toBe(false);
      const rule = plain.find(({ source }) => getPathMatch(source, { strict: true })(page))!;
      const params = getPathMatch(rule.source, { strict: true })(page) || {};
      const { parsedDestination } = prepareDestination({
        destination: rule.destination,
        params,
        query: {},
        appendParamsToQuery: false,
      });
      const proxied = await proxy(visit(page, `${COOKIE}=token`));
      expect(proxied.headers.get("x-middleware-rewrite"), page).toBe(
        `https://otto.test${parsedDestination.pathname}`,
      );
      // Its cookie jar and its session are left alone, so a skipped run loses nothing.
      expect(proxied.cookies.getAll(), page).toEqual([]);
    }
    const cookies = { otto_lang: "de" };
    for (const url of ["/studio", "/account?upgrade=1", "/studio.rsc"])
      expect(unstable_doesMiddlewareMatch({ config, url, cookies }), url).toBe(true);
    expect(unstable_doesMiddlewareMatch({ config, url: "/login", cookies })).toBe(false);
    const german = await proxy(visit("/studio", "otto_lang=de"));
    expect(german.headers.get("x-middleware-rewrite")).toBe("https://otto.test/de/studio");
  });

  describe("languages", () => {
    const rewrite = (res: Response) => res.headers.get("x-middleware-rewrite");

    it("serves every unprefixed page from the English tree, at the same address", async () => {
      for (const [path, target] of [
        ["/", "/en"],
        ["/pricing?plan=pro", "/en/pricing?plan=pro"],
        ["/ats/workday", "/en/ats/workday"],
        ["/studio?step=fix", "/en/studio?step=fix"],
        ["/s/abc123def456", "/en/s/abc123def456"],
        ["/nope", "/en/nope"],
      ] as const) {
        const res = await proxy(visit(path));
        expect(rewrite(res), path).toBe(`https://otto.test${target}`);
        expect(res.headers.get("location"), path).toBeNull();
      }
    });

    it("moves /en and /en/* to the unprefixed address for good, before any session work", async () => {
      for (const [path, target] of [
        ["/en", "/"],
        ["/en/pricing?plan=pro", "/pricing?plan=pro"],
        ["/en/ats/workday", "/ats/workday"],
      ] as const) {
        const res = await proxy(visit(path, `${COOKIE}=token`));
        expect(res.status, path).toBe(308);
        expect(res.headers.get("location"), path).toBe(`https://otto.test${target}`);
        expect(res.cookies.get("otto_lang"), path).toBeUndefined();
      }
      expect(supabase.created).toBe(0);
    });

    it("keeps that redirect on this site whatever follows the prefix", async () => {
      const res = await proxy(visit("/en//evil.example/x"));
      expect(new URL(res.headers.get("location") ?? "").origin).toBe("https://otto.test");
    });

    it("sets the app's language from a prefixed app link, then drops the prefix", async () => {
      const res = await proxy(visit("/en/dashboard/jobs?resume=r1"));
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe("https://otto.test/dashboard/jobs?resume=r1");
      expect(res.cookies.get("otto_lang")).toMatchObject({
        value: "en",
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: 365 * 24 * 60 * 60,
      });
      expect(supabase.created).toBe(0);
    });

    it("still sends a signed-out visitor from the dashboard to sign in, whatever the language", async () => {
      for (const cookie of [undefined, "otto_lang=en", "otto_lang=es"]) {
        const res = await proxy(visit("/dashboard/jobs", cookie));
        expect(res.status).toBe(307);
        expect(res.headers.get("location")).toBe(
          "https://otto.test/login?next=%2Fdashboard%2Fjobs",
        );
      }
    });

    it("serves the app in the cookie's language, and English for anything that isn't one", async () => {
      for (const [lang, segment] of [
        ["en", "en"],
        ["es", "es"],
        ["pt-BR", "pt-br"],
        ["de", "de"],
        ["pt-br", "en"],
        ["garbage", "en"],
      ] as const) {
        const res = await proxy(visit("/dashboard/jobs", `${COOKIE}=token; otto_lang=${lang}`));
        expect(rewrite(res), lang).toBe(`https://otto.test/${segment}/dashboard/jobs`);
      }
    });

    it("serves a language's public pages at their own address, without setting the app's language", async () => {
      for (const path of ["/es", "/es/pricing", "/pt-br/job-match", "/de/compare/rezi"]) {
        const res = await proxy(visit(path));
        expect(rewrite(res), path).toBeNull();
        expect(res.headers.get("location"), path).toBeNull();
        expect(res.cookies.get("otto_lang"), path).toBeUndefined();
      }
    });

    it("sets the app's language only from a prefixed app link, and sends an unknown prefix to the English 404", async () => {
      const res = await proxy(visit("/fr/studio"));
      expect(res.status).toBe(307);
      expect(res.headers.get("location")).toBe("https://otto.test/studio");
      expect(res.cookies.get("otto_lang")?.value).toBe("fr");
      for (const path of ["/xx/pricing", "/pt-pt", "/ES/pricing"]) {
        const unknown = await proxy(visit(path));
        expect(rewrite(unknown), path).toBe(`https://otto.test/en${path}`);
        expect(unknown.cookies.get("otto_lang"), path).toBeUndefined();
      }
    });

    it("leaves routes outside [lang] and public files where they are", async () => {
      for (const path of [
        "/auth/callback?code=x",
        "/guides/jobs-board.mp4",
        "/fonts/pdf/carlito/Carlito-Regular.ttf",
      ]) {
        const res = await proxy(visit(path));
        expect(rewrite(res), path).toBeNull();
        expect(res.headers.get("location"), path).toBeNull();
      }
    });
  });

  describe("the job board, company and startup job pages", () => {
    const ORIGIN = "https://otto.test";
    const runsOn = (url: string) => unstable_doesMiddlewareMatch({ config, url });
    const prefixes = ["", ...ENABLED_LOCALES.map((locale) => `/${localeSegment(locale)}`)];
    const urls = prefixes.flatMap((prefix) =>
      [
        "",
        "/companies",
        "/companies/acme",
        "/startup-jobs",
        "/startup-jobs/remote",
        "/map",
        "/map/london",
        "/salaries",
        "/chrome-extension",
        "/free-tools",
        "/pricing",
      ].flatMap((page) => {
        const path = `${prefix}${page}` || "/";
        return [path, `${path}?page=2&utm_source=x`];
      }),
    );

    const outcome = (res: Awaited<ReturnType<typeof proxy>>) => ({
      status: res.status,
      location: res.headers.get("location"),
      rewrite: res.headers.get("x-middleware-rewrite"),
      promo: res.cookies.get("otto_promo")?.value,
    });
    const served = (status: number, location: string | null, rewrite: string | null) => ({
      status,
      location,
      rewrite,
      promo: undefined,
    });

    // Next's order (proxy.md): next.config's redirects, then the proxy where its matcher runs it, then beforeFiles rewrites.
    async function route(url: string, cookie?: string) {
      const { pathname, searchParams } = new URL(url, ORIGIN);
      const query = Object.fromEntries(searchParams);
      const request = { headers: {} } as unknown as Parameters<typeof matchHas>[0];
      const follow = (rule: {
        source: string;
        destination: string;
        has?: RouteHas[];
        missing?: RouteHas[];
      }) => {
        const params = getPathMatch(rule.source, { strict: true })(pathname);
        if (!params || !matchHas(request, query, rule.has, rule.missing)) return null;
        const to = prepareDestination({
          destination: rule.destination,
          params,
          query,
          appendParamsToQuery: false,
        }).parsedDestination;
        const search = new URLSearchParams(to.query as Record<string, string>).toString();
        return `${ORIGIN}${to.pathname}${search ? `?${search}` : ""}`;
      };
      for (const rule of (await nextConfig.redirects?.()) ?? []) {
        const location = follow(rule);
        if (location) return served(rule.permanent ? 308 : 307, location, null);
      }
      if (runsOn(url)) return outcome(await proxy(visit(url, cookie)));
      const rewrites = await nextConfig.rewrites?.();
      for (const rule of Array.isArray(rewrites) ? [] : (rewrites?.beforeFiles ?? [])) {
        const rewrite = follow(rule);
        if (rewrite) return served(200, null, rewrite);
      }
      return served(200, null, null);
    }

    it("skips their page loads in every language, and every request for a detail page", () => {
      for (const url of urls) expect(runsOn(url), url).toBe(false);
      // In-app navigations to them too: Vercel's rewrites carry the .rsc and .segments endings along.
      for (const url of [
        "/companies/acme.rsc",
        "/es/startup-jobs/remote.rsc",
        "/companies.rsc",
        "/es/startup-jobs.rsc",
        "/companies.segments/_tree.segment.rsc",
        "/pricing.rsc",
      ]) {
        expect(runsOn(url), url).toBe(false);
      }
    });

    it("leaves them to next.config's rules, which give every visitor what the proxy gives them", async () => {
      for (const url of urls) {
        for (const cookie of [undefined, "otto_lang=es", `${COOKIE}=token`]) {
          const proxied = outcome(await proxy(visit(url, cookie)));
          expect(await route(url, cookie), `${url} ${cookie}`).toEqual(proxied);
        }
      }
      expect(await route("/companies/acme?page=2")).toEqual(
        served(200, null, `${ORIGIN}/en/companies/acme?page=2`),
      );
      expect(await route("/en/startup-jobs/remote")).toEqual(
        served(308, `${ORIGIN}/startup-jobs/remote`, null),
      );
      // One hop to the bare page, with no trailing slash, for the index pages too.
      expect(await route("/en/companies")).toEqual(served(308, `${ORIGIN}/companies`, null));
      expect(await route("/en/startup-jobs")).toEqual(served(308, `${ORIGIN}/startup-jobs`, null));
      expect(await route("/companies")).toEqual(served(200, null, `${ORIGIN}/en/companies`));
      expect(await route("/startup-jobs")).toEqual(served(200, null, `${ORIGIN}/en/startup-jobs`));
      // next.config's redirects ignore case, so an uppercase /EN moves too (the proxy gave it the 404).
      expect(await route("/EN/companies/acme")).toEqual(
        served(308, `${ORIGIN}/companies/acme`, null),
      );
      expect(await route("/pt-br/companies")).toEqual(served(200, null, null));
      expect(await route("/")).toEqual(served(200, null, `${ORIGIN}/en`));
      expect(await route("/en")).toEqual(served(308, `${ORIGIN}/`, null));
      expect(await route("/en/pricing")).toEqual(served(308, `${ORIGIN}/pricing`, null));
    });

    it("gives every company the one static page at its own address, with no proxy run", async () => {
      for (const prefix of prefixes) expect(runsOn(`${prefix}/company/acme-2`), prefix).toBe(false);
      expect(await route("/company/acme-2?job=x1")).toEqual(
        served(200, null, `${ORIGIN}/en/company?job=x1`),
      );
      expect(await route("/pt-br/company/acme-2")).toEqual(
        served(200, null, `${ORIGIN}/pt-br/company`),
      );
      expect(await route("/en/company/acme-2")).toEqual(
        served(308, `${ORIGIN}/company/acme-2`, null),
      );
    });

    it("moves the old map of startup jobs to the map, in each language", async () => {
      expect(await route("/startup-jobs/map")).toEqual(served(308, `${ORIGIN}/map`, null));
      expect(await route("/en/startup-jobs/map")).toEqual(served(308, `${ORIGIN}/map`, null));
      expect(await route("/pt-br/startup-jobs/map")).toEqual(
        served(308, `${ORIGIN}/pt-br/map`, null),
      );
    });

    it("still runs on them for a promo link, so the code is kept, from the same response as before", async () => {
      for (const url of urls) {
        const promo = `${url}${url.includes("?") ? "&" : "?"}${PROMO_PARAM}=PRODUCTHUNT`;
        expect(runsOn(promo), promo).toBe(true);
        expect((await route(promo)).promo, promo).toBe("PRODUCTHUNT");
      }
      expect(await route("/en/companies/acme?code=PRODUCTHUNT")).toEqual({
        ...served(308, `${ORIGIN}/companies/acme?code=PRODUCTHUNT`, null),
        promo: "PRODUCTHUNT",
      });
    });

    it("sends look-alike pages, unknown prefixes and bots' guesses to the 404 with no run, and no real address", async () => {
      const rewrites = await nextConfig.rewrites?.();
      const after = Array.isArray(rewrites) ? [] : (rewrites?.afterFiles ?? []);
      const target = (path: string) =>
        after.find((rule) => getPathMatch(rule.source, { strict: true })(path))?.destination;
      for (const url of [
        "/companies-hiring",
        "/mapx",
        "/pricingx",
        "/startup-hiring-reports",
        "/hiring-signals-x",
        "/xx/companies",
        "/english",
        "/apiary",
        "/wp-login.php",
        "/ads.txt",
        "/wp-content/uploads/x.png",
      ]) {
        expect(runsOn(url), url).toBe(false);
        expect(target(url), url).toBe("/en/not-found");
      }
      // Everything with a dynamic route behind it: the languages, the API and the markdown copies.
      for (const url of [
        "/en",
        "/en/map/london",
        "/pt-br/companies/acme",
        "/es.rsc",
        "/es.segments/_tree.segment.rsc",
        "/es/dashboard/applications/1",
        "/api/board/abc/post",
        "/md/pricing",
        "/_next/static/chunks/app.js",
        "/_vercel/insights/view",
      ]) {
        expect(target(url), url).not.toBe("/en/not-found");
      }
    });

    // Wave 7: the hiring report (and its CSV) and hiring signals are lean route handlers that next.config's
    // rewrites and redirects reach, in every language (a language without the page gets its 404 there).
    it("never runs on the hiring report, its CSV or hiring signals", () => {
      for (const prefix of prefixes) {
        for (const page of [
          "/startup-hiring-report",
          "/startup-hiring-report/data.csv",
          "/hiring-signals",
        ]) {
          expect(runsOn(`${prefix}${page}`), `${prefix}${page}`).toBe(false);
        }
      }
    });

    // The simulation above uses Next's prepareDestination, which handles an empty `:path*` well. Vercel
    // turns the rules into regexes with routing-utils instead, where an empty `:path*` left /companies/ (a
    // second redirect, and a rewrite that can miss the prerendered page and run a function). So each page
    // has an exact rule and a `:path+` one; this runs them through the same converter as Next's adapter.
    it("give Vercel's router one hop and no trailing slash for every page shape", async () => {
      const { convertRedirects, convertRewrites } = (await import(
        // @ts-expect-error: Next's bundled copy ships no types.
        "next/dist/compiled/@vercel/routing-utils/superstatic.js"
      )) as {
        convertRedirects: (rules: unknown[], code: number) => VercelRoute[];
        convertRewrites: (rules: unknown[], keys: string[]) => VercelRoute[];
      };
      type VercelRoute = { src: string; dest?: string; headers?: { Location?: string } };
      const ours = (rule: { source: string }) =>
        /^\/(en\/?)?$|^\/(en\/)?(companies|startup-jobs|map|pricing)(\/|$)/.test(rule.source);
      const rewrites = await nextConfig.rewrites?.();
      const routes = [
        ...convertRedirects(((await nextConfig.redirects?.()) ?? []).filter(ours), 307),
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
      for (const route of routes) expect(route.src, route.src).not.toMatch(/\)\?\$?$/);
      expect(target("/en/companies")).toBe("/companies");
      expect(target("/en/startup-jobs")).toBe("/startup-jobs");
      expect(target("/en/companies/acme")).toBe("/companies/acme");
      expect(target("/companies")).toBe("/en/companies");
      expect(target("/startup-jobs")).toBe("/en/startup-jobs");
      expect(target("/startup-jobs/remote")).toBe("/en/startup-jobs/remote");
      expect(target("/companies-hiring")).toBeNull();
      expect(target("/")).toBe("/en");
      expect(target("/en")).toBe("/");
      expect(target("/en/pricing")).toBe("/pricing");
      expect(target("/pricing")).toBe("/en/pricing");
      expect(target("/map/london")).toBe("/en/map/london");
    });
  });
});
