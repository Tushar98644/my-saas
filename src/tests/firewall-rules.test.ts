import { globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import vercel from "../../vercel.json";

// vercel.json's rules run in front of the CDN, where no other test sees them stop a real visitor.
type Rule = {
  src: string;
  methods?: string[];
  has?: { type: string; key: string; value?: string }[];
  mitigate: { action: string };
};
type Ask = { method?: string; headers?: Record<string, string>; query?: Record<string, string> };

const CHROME =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/160.0.0.0 Safari/537.36";

function meets(
  action: string,
  path: string,
  { method = "GET", headers = {}, query = {} }: Ask = {},
): boolean {
  const sent: Record<string, string> = { "user-agent": CHROME, ...headers };
  return (vercel.routes as Rule[]).some(
    ({ src, methods, has = [], mitigate }) =>
      mitigate.action === action &&
      new RegExp(`^${src}$`).test(path) &&
      (!methods || methods.includes(method)) &&
      has.every(({ type, key, value }) => {
        const from = type === "query" ? query : sent;
        return value === undefined ? key in from : new RegExp(`^${value}$`).test(from[key] ?? "");
      }),
  );
}

const denied = (path: string, ask?: Ask) => meets("deny", path, ask);
const checked = (path: string, userAgent: string) =>
  meets("challenge", path, { headers: { "user-agent": userAgent } });

const json = { "content-type": "application/json", "content-length": "2048" };
const file = { "content-type": "multipart/form-data; boundary=x", "content-length": "4100000" };

describe("the firewall rules in vercel.json", () => {
  it("let every real visit through", () => {
    for (const path of [
      "/",
      "/map/london",
      "/es/pricing",
      "/dashboard",
      "/api/board",
      "/auth/callback",
    ])
      expect(denied(path), path).toBe(false);
    for (const path of ["/api/activity", "/api/board/fit", "/api/mcp", "/api/billing/webhook"])
      expect(denied(path, { method: "POST", headers: json }), path).toBe(false);
    for (const path of ["/api/import", "/api/check", "/api/transcribe"])
      expect(denied(path, { method: "POST", headers: file }), path).toBe(false);
    expect(denied("/api/extension/profile", { method: "OPTIONS" })).toBe(false);
    expect(denied("/api/resumes/1", { method: "PUT", headers: json })).toBe(false);
    expect(denied("/_vercel/insights/view", { method: "POST", headers: json })).toBe(false);
    for (const agent of ["Googlebot/2.1", "bingbot/2.0", "OAI-SearchBot/1.0", "PerplexityBot/1.0"])
      expect(denied("/", { headers: { "user-agent": `Mozilla/5.0 (compatible; ${agent})` } })).toBe(
        false,
      );
  });

  it("keep the crawler of Meta's assistant off the page kinds with thousands of pages", () => {
    const meta = {
      headers: { "user-agent": "meta-webindexer/1.1 (+https://example.com/crawler)" },
    };
    for (const path of [
      "/companies/acme",
      "/company/acme",
      "/jobs/remote",
      "/fr/jobs/remote",
      "/pt-br/companies/acme",
      "/startup-jobs/yc",
      "/de/map/berlin",
      "/salaries/software-engineer",
    ]) {
      expect(denied(path, meta), path).toBe(true);
      expect(denied(path), path).toBe(false);
      expect(
        denied(path, { headers: { "user-agent": "Mozilla/5.0 (compatible; Googlebot/2.1)" } }),
        path,
      ).toBe(false);
    }
    for (const path of ["/", "/es", "/job-match", "/blog/ats-resume", "/companies", "/pricing"])
      expect(denied(path, meta), path).toBe(false);
    for (const path of ["/login", "/fr/login"]) expect(denied(path, meta), path).toBe(true);
    for (const path of ["/", "/de", "/company/acme"]) {
      expect(denied(path, { ...meta, query: { job: "abc" } }), path).toBe(true);
      expect(denied(path, { query: { job: "abc" } }), path).toBe(false);
    }
  });

  it("stop what no real visitor sends", () => {
    expect(denied("/pricing", { headers: { "next-action": "x" } })).toBe(true);
    expect(denied("/pricing", { method: "POST" })).toBe(true);
    expect(denied("/", { headers: { "content-type": "multipart/form-data;x" } })).toBe(true);
    expect(denied("/api/jobs/cities", { method: "PUT" })).toBe(true);
    expect(denied("/api/feedback", { method: "POST", headers: file })).toBe(true);
    expect(denied("/api/import/x", { method: "POST", headers: file })).toBe(true);
    expect(denied("/", { headers: { "user-agent": "Mozilla/5.0 (compatible; GPTBot/1.2)" } })).toBe(
      true,
    );
  });
});

// People's Chrome renews itself, so a version this old is nearly always a program's.
describe("the human check for a Chrome too old for people", () => {
  const chrome = (version: string, system = "Windows NT 10.0; Win64; x64", after = "") =>
    `Mozilla/5.0 (${system}) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/${version} Safari/537.36${after}`;

  it("meets old versions on pages, in every language", () => {
    for (const version of ["145.0.0.0", "114.0.0.0", "99.0.4844.51", "149.0.0.0"])
      for (const path of ["/", "/company/acme", "/pt-br/company/acme", "/jobs"])
        expect(checked(path, chrome(version)), `${version} ${path}`).toBe(true);
    expect(checked("/", chrome("101.0.4951.64", undefined, " Edg/101.0.1210.47"))).toBe(true);
    expect(checked("/", chrome("145.0.77.12x", undefined, " OPR/1"))).toBe(true);
  });

  it("never meets people's browsers, good bots, or what can't answer a check", () => {
    for (const agent of [
      chrome("150.0.0.0"),
      chrome("160.0.0.0", "Macintosh; Intel Mac OS X 10_15_7"),
      chrome(
        "131.0.0.0",
        undefined,
        "; compatible; OAI-SearchBot/1.4; +https://openai.com/searchbot",
      ),
      chrome("158.0.0.0", undefined, " OPR/142.0.0.0"),
      "Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36",
      "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
      "Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)",
      "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Googlebot/2.1; +http://www.google.com/bot.html) Chrome/131.0.0.0 Safari/537.36",
    ])
      expect(checked("/company/acme", agent), agent).toBe(false);
    for (const path of [
      "/api/board",
      "/api/extension/profile",
      "/auth/callback",
      "/_l/a/a.js",
      "/robots.txt",
      "/llms.txt",
      "/sitemap.xml",
      "/sitemap/3.xml",
    ])
      expect(checked(path, chrome("145.0.0.0")), path).toBe(false);
  });
});

// A saved page (ISR) per name would let a bot fill the plan's writes with names it makes up.
describe("pages with a name in their address", () => {
  it("are saved only for the names we list", () => {
    const routes = globSync("src/app/**/*]/{route.ts,page.tsx}").filter(
      (path) => !path.endsWith("[lang]/route.ts"),
    );
    expect(routes.length).toBeGreaterThan(10);
    const open = routes.filter((path) => {
      const code = readFileSync(path, "utf8");
      return /"force-static"|const revalidate/.test(code) && !/dynamicParams = false/.test(code);
    });
    expect(open).toEqual([]);
  });
});
