import { globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import vercel from "../../vercel.json";

// The deny rules in vercel.json run in front of the CDN, where no other test would see them block a real visitor.
type Rule = {
  src: string;
  methods?: string[];
  has?: { type: string; key: string; value?: string }[];
};
type Ask = { method?: string; headers?: Record<string, string> };

const CHROME =
  "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36";

function denied(path: string, { method = "GET", headers = {} }: Ask = {}): boolean {
  const sent: Record<string, string> = { "user-agent": CHROME, ...headers };
  return (vercel.routes as Rule[]).some(
    ({ src, methods, has = [] }) =>
      new RegExp(`^${src}$`).test(path) &&
      (!methods || methods.includes(method)) &&
      has.every(({ key, value }) =>
        value === undefined ? key in sent : new RegExp(`^${value}$`).test(sent[key] ?? ""),
      ),
  );
}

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
