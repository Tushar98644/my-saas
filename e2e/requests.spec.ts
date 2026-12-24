import type { BrowserContext, Page, Request } from "@playwright/test";
import { maybeReady, type ReadyName } from "@/features/board/lib/ready";
import { TOUR_SEEN_KEY } from "@/features/board/components/tour/tour-seen";
import { E2E_BASE_URL } from "./env";
import { expect, stubMap, test } from "./fixtures";
import { seedResume, signIn, subscribe } from "./helpers";

// What opening a page may ask of Vercel (docs/architecture.md, "What a page may cost"): 2 requests signed out, 3 signed
// in, the page itself included. A page left sends one more, its note for the analytics; a browser run by a script sends
// none, so these limits are one lower, but for the app's pages, whose note waits in the browser for the next one.
// What each request costs the database is counted in src/app/api/statements.test.ts.
const SIGNED_OUT = 1;
const SIGNED_IN = 2;
const APP = 2;
// Its jobs come from the API: in a public file, all companies' together were the whole list (docs/job-files.md).
const COMPANY = "/company/harbour-clinic";

const PUBLIC_PAGES = [
  "/",
  "/companies",
  COMPANY,
  "/salaries",
  "/map",
  "/map/berlin",
  "/free-tools",
  "/pricing",
  "/job-match",
];
const APP_PAGES = [
  "/dashboard",
  "/dashboard/jobs",
  "/dashboard/applications",
  "/dashboard/resumes",
  "/dashboard/trash",
  "/dashboard/account",
];

const FILES = new Set(["script", "stylesheet", "font", "image", "media", "manifest", "websocket"]);
// Scripts, fonts and pictures come from the CDN, and so do the board's common answers (READY_URL), which next dev asks
// its own API for.
function costs(request: Request): string | null {
  const url = new URL(request.url());
  if (url.origin !== E2E_BASE_URL || FILES.has(request.resourceType())) return null;
  if (/^\/(_next|__nextjs|_l)|\.\w+$/.test(url.pathname)) return null;
  const [, name = "board", company] =
    /^\/api\/board(?:\/(companies|places|salaries)(\/[^/]+)?)?$/.exec(url.pathname) ?? [];
  if (/^\/api\/board(\/|$)/.test(url.pathname) && !/\/fit$/.test(url.pathname))
    if (company || maybeReady(name as ReadyName, url.search.slice(1))) return null;
  return `${request.method()} ${url.pathname}${url.search}`;
}

async function opened(context: BrowserContext, path: string): Promise<string[]> {
  const page = await context.newPage();
  await stubMap(page);
  const asked: string[] = [];
  page.on("request", (request) => {
    const what = costs(request);
    if (what) asked.push(what);
  });
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  await page.close();
  return asked;
}

// Every page as a new browser opens it, then all of them again in the browser that has been there.
async function check(page: Page, paths: readonly string[], limit: number): Promise<void> {
  for (const visit of ["first", "later"])
    for (const path of paths) {
      if (visit === "first")
        await page.evaluate((seen) => {
          localStorage.clear();
          sessionStorage.clear();
          localStorage.setItem(seen, "1");
        }, TOUR_SEEN_KEY);
      const asked = await opened(page.context(), path);
      expect
        .soft(asked.length, `${path}, ${visit} visit, asked:\n${asked.join("\n")}\n`)
        .toBeLessThanOrEqual(path === COMPANY ? limit + 1 : limit);
    }
}

test.describe("what a page asks of Vercel", () => {
  // Every page twice, and next dev compiles each on its first visit.
  test.setTimeout(300_000);

  test("signed out: the page and nothing else", async ({ page }) => {
    await page.goto("/terms");
    await check(page, [...PUBLIC_PAGES, "/studio"], SIGNED_OUT);
  });

  for (const plan of ["free", "pro"] as const)
    test(`signed in on ${plan}: 3 at most`, async ({ page }) => {
      await signIn(page);
      if (plan === "pro") await subscribe(page);
      await seedResume(page);
      const made = await page.request.post("/api/applications", {
        data: {
          company: "Harbour Clinic",
          role: "Nurse",
          status: "applied",
          appliedAt: Date.now(),
        },
      });
      const { application } = (await made.json()) as { application: { id: string } };
      await page.goto("/terms");
      await check(page, [...PUBLIC_PAGES, "/studio"], SIGNED_IN);
      await check(page, [...APP_PAGES, `/dashboard/applications/${application.id}`], APP);
    });
});
