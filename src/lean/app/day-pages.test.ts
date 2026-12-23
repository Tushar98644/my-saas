import { beforeEach, describe, expect, it, vi } from "vitest";
import type { PutMeta } from "@/features/jobs/lib/files/sink";
import { DAY_PAGES, dayFolder } from "./day-pages";
import { publishDayPages, putDayPage } from "./publish-day";

const answers = vi.hoisted(() => ({ page: null as unknown as (lang: string) => Response }));
vi.mock("@/lean/app/route", () => ({
  languagesOf: async () => [],
  lightPage: () => async (_request: Request, context: { params: Promise<{ lang: string }> }) =>
    answers.page((await context.params).lang),
}));

const FOLDER = "pages/day/dpl_1/";
const held = new Map<string, { html: string; meta: PutMeta }>();
const put = async (key: string, bytes: Uint8Array, meta: PutMeta) => {
  held.set(key, { html: Buffer.from(bytes).toString(), meta });
};
beforeEach(() => held.clear());

describe("the day's pages", () => {
  it("have the addresses people see, and a file in each language", () => {
    const file = (address: string) => DAY_PAGES.find((page) => page.address === address);
    expect(DAY_PAGES).toHaveLength(25);
    expect(file("/")).toMatchObject({ file: "en/home.html", built: "en.body" });
    expect(file("/pt-br")).toMatchObject({ file: "pt-br/home.html", built: "pt-br.body" });
    expect(file("/salaries")).toMatchObject({
      file: "en/salaries.html",
      built: "en/salaries.body",
    });
    expect(file("/de/map")).toMatchObject({ file: "de/map.html", built: "de/map.body" });
  });

  it("have a folder for each deployment, in production only", () => {
    const env = { STATIC_FILES_URL: "https://data.example", VERCEL_ENV: "production" };
    expect(dayFolder({ ...env, VERCEL_DEPLOYMENT_ID: "dpl_1" })).toBe(FOLDER);
    expect(dayFolder(env)).toBeUndefined();
    expect(
      dayFolder({ ...env, VERCEL_ENV: "preview", VERCEL_DEPLOYMENT_ID: "dpl_1" }),
    ).toBeUndefined();
  });

  it("are never half a page, and keep their email links on Cloudflare", async () => {
    const page = { file: "en/home.html", address: "/" };
    await expect(putDayPage(put, FOLDER, page, "<html><body>")).rejects.toThrow("finished");
    await putDayPage(put, FOLDER, page, '<html><a href="mailto:a@b.example">Mail</a></html>');
    expect(held.get(`${FOLDER}en/home.html`)?.html).toContain("<!--email_off-->");
  });

  it("are all written again, and one that fails keeps the page it had", async () => {
    answers.page = (lang) =>
      lang === "de" ? new Response("no", { status: 404 }) : new Response(`<html>${lang}</html>`);
    const report = vi.fn();
    const failed = await publishDayPages(put, FOLDER, Date.now() + 60_000, report);
    expect(failed).toEqual(["/de", "/de/companies", "/de/salaries", "/de/map", "/de/pricing"]);
    expect(report).toHaveBeenCalledTimes(5);
    expect(held.size).toBe(20);
    expect(held.get(`${FOLDER}fr/map.html`)?.html).toBe("<html>fr</html>");
    expect(held.has(`${FOLDER}de/home.html`)).toBe(false);
    // Out of time: nothing is written, and every page is named.
    held.clear();
    expect(await publishDayPages(put, FOLDER, Date.now() - 1, report)).toHaveLength(25);
    expect(held.size).toBe(0);
  });
});
