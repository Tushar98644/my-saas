import { describe, expect, it } from "vitest";
import { appUrl } from "@/lib/env";
import { GET, generateStaticParams } from "./route";

const get = (path: string[]) => GET(new Request("http://localhost/"), { params: Promise.resolve({ path }) });

describe("page markdown route", () => {
  it("prints a copy for each page, the home page as index", () => {
    const params = generateStaticParams();
    expect(params).toContainEqual({ path: ["index"] });
    expect(params).toContainEqual({ path: ["blog", "tell-me-about-yourself"] });
    expect(params.length).toBeGreaterThan(100);
  });

  it("serves markdown with the page itself as canonical, and 404s for no page", async () => {
    const page = await get(["blog", "tell-me-about-yourself"]);
    expect(page.status).toBe(200);
    expect(page.headers.get("Content-Type")).toBe("text/markdown; charset=utf-8");
    expect(page.headers.get("Link")).toBe(`<${appUrl()}/blog/tell-me-about-yourself>; rel="canonical"`);
    expect(await page.text()).toMatch(/^# How to answer/);
    expect((await get(["index"])).headers.get("Link")).toContain(`<${appUrl()}`);
    expect((await get(["nope"])).status).toBe(404);
  });
});
