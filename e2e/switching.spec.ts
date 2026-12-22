import type { Page } from "@playwright/test";
import { expect, stubMap, test } from "./fixtures";

// Moving between the light pages inside one document (docs/light-pages.md "Switching", src/lean/app/switch.ts): what a
// page load gives for free (the place, Back, focus, the title) and what must still become one.

const MENU = ["/companies", "/salaries", "/map", "/free-tools", "/"] as const;
const SLOW_MS = 1_500;

test.beforeEach(({ page }) => stubMap(page));

type Marked = Window & { firstDocument?: boolean };

// The bar asks who is signed in once the page's script runs, so Sign in showing means the page answers to clicks.
async function ready(page: Page) {
  await expect(page.getByRole("banner").getByRole("link", { name: "Sign in" })).toBeVisible();
}
async function open(page: Page, path: string) {
  await page.goto(path);
  await ready(page);
  await page.evaluate(() => void ((window as Marked).firstDocument = true));
}
const sameDocument = (page: Page) => page.evaluate(() => (window as Marked).firstDocument === true);
const place = (page: Page) => page.evaluate(() => Math.round(window.scrollY));
const address = (page: Page) => {
  const { pathname, search, hash } = new URL(page.url());
  return pathname + search + hash;
};

const barLink = (page: Page, path: string) => page.locator(`header a[href="${path}"]`).first();
// A link to anywhere, at the top of the page's text.
const follow = (page: Page, href: string) =>
  page.evaluate((to) => {
    const link = document.createElement("a");
    link.href = to;
    document.querySelector("main")!.prepend(link);
    link.click();
  }, href);

async function scrollTo(page: Page, y: number) {
  await page.evaluate(
    (top) =>
      new Promise((done) => {
        window.addEventListener("scroll", () => requestAnimationFrame(done), { once: true });
        window.scrollTo({ top, behavior: "instant" });
      }),
    y,
  );
  expect(await place(page)).toBe(y);
}

async function switchTo(page: Page, path: string) {
  await barLink(page, path).click();
  await shows(page, path);
}
// The page of that address is on screen and has been started: its title is read out last.
async function shows(page: Page, path: string) {
  await expect.poll(() => address(page)).toBe(path);
  await expect
    .poll(() =>
      page.evaluate(
        () =>
          !document.getElementById("page-data") &&
          document.querySelector("body > [aria-live=assertive]")?.textContent === document.title,
      ),
    )
    .toBe(true);
}

async function delay(page: Page, path: string) {
  await page.route(`**${path}`, async (route) => {
    await new Promise((done) => setTimeout(done, SLOW_MS));
    await route.continue().catch(() => {});
  });
}

test.describe("a click on a link", () => {
  test("shows the page in the same document, from its top, named and read out", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await open(page, "/");
    await scrollTo(page, 700);
    await switchTo(page, "/companies");
    expect(await sameDocument(page)).toBe(true);
    expect(await place(page)).toBe(0);
    await expect(page).toHaveTitle(/Companies/i);
    await expect(barLink(page, "/companies")).toHaveAttribute("aria-current", "page");
    // The head follows a moment later: search and sharing read it, the visitor doesn't.
    const canonical = page.locator("link[rel=canonical]");
    await expect(canonical).toHaveAttribute("href", /\/companies$/);
    await expect(canonical).toHaveCount(1);
    await page.keyboard.press("Tab");
    await expect(page.locator(":focus")).toHaveAttribute("href", "#main");
    expect(errors).toEqual([]);
  });

  test("asks for each page once, and not again on a second round", async ({ page }) => {
    await open(page, "/");
    const asked: string[] = [];
    page.on("request", (request) => {
      const { pathname } = new URL(request.url());
      if ((MENU as readonly string[]).includes(pathname)) asked.push(pathname);
    });
    for (const path of MENU) await switchTo(page, path);
    expect(asked.sort()).toEqual([...MENU].sort());
    for (const path of MENU) await switchTo(page, path);
    expect(asked).toHaveLength(MENU.length);
    expect(await sameDocument(page)).toBe(true);
  });

  test("asks for nothing the mouse didn't go to: a page put under it is no hover", async ({
    page,
  }) => {
    await open(page, "/companies");
    const rules = page.locator('script[type="speculationrules"]');
    await expect(rules).toHaveCount(1);
    await switchTo(page, "/free-tools");
    await expect(rules).toHaveCount(0);
    await page.mouse.move(300, 400);
    await expect(rules).toHaveCount(1);
  });

  test("three quick ones: the last wins and leaves one step behind it", async ({ page }) => {
    await open(page, "/");
    await page.evaluate(() => {
      for (const to of ["/companies", "/map", "/salaries"])
        document.querySelector<HTMLElement>(`header a[href="${to}"]`)!.click();
    });
    await shows(page, "/salaries");
    await page.goBack();
    await shows(page, "/");
    expect(await sameDocument(page)).toBe(true);
  });

  test("with a search in it opens that search, which stays out of the next page's address", async ({
    page,
  }) => {
    const box = page.getByRole("search").getByLabel("What", { exact: true });
    await open(page, "/companies");
    await follow(page, "/?q=nurse");
    await shows(page, "/?q=nurse");
    await expect(box).toHaveValue("nurse");
    await switchTo(page, "/salaries");
    await page.goBack();
    await shows(page, "/?q=nurse");
    await expect(box).toHaveValue("nurse");
    expect(await sameDocument(page)).toBe(true);
  });

  test("held with Cmd or Ctrl opens a tab and leaves this page alone", async ({ page }) => {
    await open(page, "/");
    const [tab] = await Promise.all([
      page.context().waitForEvent("page"),
      barLink(page, "/companies").click({ modifiers: ["ControlOrMeta"] }),
    ]);
    await expect.poll(() => address(tab)).toBe("/companies");
    expect(address(page)).toBe("/");
    expect(await sameDocument(page)).toBe(true);
  });

  test("works from the menu, on a phone too @mobile", async ({ page }) => {
    const phone = (page.viewportSize()?.width ?? 0) < 700;
    await page.goto("/");
    await expect(page.locator("#main").getByRole("article").first()).toBeVisible();
    await page.evaluate(() => void ((window as Marked).firstDocument = true));
    await scrollTo(page, 800);
    if (phone) await page.getByRole("banner").getByRole("button", { name: /menu/i }).tap();
    const link = page.locator('a[href="/companies"]:visible').first();
    await (phone ? link.tap() : link.click());
    await shows(page, "/companies");
    expect(await sameDocument(page)).toBe(true);
    expect(await place(page)).toBe(0);
    await expect(page.locator("dialog[open]")).toHaveCount(0);
    expect(await page.evaluate(() => getComputedStyle(document.body).overflowY)).not.toBe("hidden");
    await page.goBack();
    await shows(page, "/");
    await expect.poll(() => place(page)).toBe(800);
  });

  test("36 of them leave no listeners behind", async ({ page }) => {
    test.slow();
    await open(page, "/");
    const cdp = await page.context().newCDPSession(page);
    const listeners = async () => {
      let count = 0;
      for (const expression of ["window", "document"]) {
        const { result } = await cdp.send("Runtime.evaluate", { expression });
        const held = await cdp.send("DOMDebugger.getEventListeners", {
          objectId: result.objectId!,
        });
        count += held.listeners.length;
      }
      return count;
    };
    const round = async () => {
      for (const path of MENU) await switchTo(page, path);
    };
    await round();
    await expect.poll(listeners).toBeGreaterThan(0);
    const before = await listeners();
    for (let i = 0; i < 6; i++) await round();
    await switchTo(page, "/companies");
    await switchTo(page, "/");
    await expect.poll(async () => (await listeners()) - before).toBeLessThanOrEqual(1);
    expect(await sameDocument(page)).toBe(true);
  });
});

test.describe("Back", () => {
  test("lands where each page was left, and Forward too", async ({ page }) => {
    await open(page, "/");
    await scrollTo(page, 900);
    await switchTo(page, "/pricing");
    await scrollTo(page, 300);
    await switchTo(page, "/salaries");
    await page.goBack();
    await shows(page, "/pricing");
    await expect.poll(() => place(page)).toBe(300);
    await page.goBack();
    await shows(page, "/");
    await expect.poll(() => place(page)).toBe(900);
    await page.goForward();
    await shows(page, "/pricing");
    await expect.poll(() => place(page)).toBe(300);
    expect(await sameDocument(page)).toBe(true);
  });

  test("finds the place in the list after a reload on the way", async ({ page }) => {
    await open(page, "/");
    await scrollTo(page, 900);
    await switchTo(page, "/companies");
    await page.reload();
    await ready(page);
    await page.goBack();
    await expect.poll(() => address(page)).toBe("/");
    await expect(page.locator("#main").getByRole("article").first()).toBeAttached();
    await expect.poll(() => place(page)).toBe(900);
  });

  test("finds the place in the list after a normal page load on the way", async ({ page }) => {
    await open(page, "/");
    await scrollTo(page, 500);
    await switchTo(page, "/companies");
    await page.goto("/login");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.goBack();
    await ready(page);
    await expect.poll(() => address(page)).toBe("/companies");
    await page.goBack();
    await expect.poll(() => address(page)).toBe("/");
    await expect(page.locator("#main").getByRole("article").first()).toBeAttached();
    await expect.poll(() => place(page)).toBe(500);
  });

  test("finds what was typed on the salaries, tools and map pages", async ({ page }) => {
    await open(page, "/salaries");
    const job = page.getByRole("search").getByRole("combobox").first();
    await job.fill("nurse");
    await job.press("Enter");
    await expect.poll(() => address(page)).toBe("/salaries?q=nurse");
    await switchTo(page, "/free-tools");
    const tool = page.getByRole("searchbox").first();
    await tool.fill("salary");
    await switchTo(page, "/map");
    await page.goBack();
    await shows(page, "/free-tools");
    await expect(tool).toHaveValue("salary");
    await page.goBack();
    await shows(page, "/salaries?q=nurse");
    await expect(job).toHaveValue("nurse");
    await page.reload();
    await expect(job).toHaveValue("nurse");
  });

  test("finds it over two steps at once, from a page that was loaded", async ({ page }) => {
    await open(page, "/");
    await scrollTo(page, 500);
    await switchTo(page, "/companies");
    await page.goto("/login");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await page.evaluate(() => history.go(-2));
    await expect.poll(() => address(page)).toBe("/");
    await expect(page.locator("#main").getByRole("article").first()).toBeAttached();
    await expect.poll(() => place(page)).toBe(500);
  });

  // Its list is not in the page's file: it comes a moment after.
  test("finds the place on a city's page, at once and after a reload", async ({ page }) => {
    await open(page, "/map/berlin");
    await expect(page.locator("[data-job]").first()).toBeVisible();
    const low = await page.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    await scrollTo(page, low);
    await switchTo(page, "/pricing");
    await page.goBack();
    await shows(page, "/map/berlin");
    await expect.poll(() => place(page)).toBe(low);
    await switchTo(page, "/pricing");
    await page.reload();
    await ready(page);
    await page.goBack();
    await expect.poll(() => address(page)).toBe("/map/berlin");
    await expect.poll(() => place(page)).toBe(low);
  });

  test("before a slow page came stays on the list and closes the job", async ({ page }) => {
    await open(page, "/");
    await delay(page, "/map");
    await page.locator("[data-job] h3 button").nth(2).click();
    await expect.poll(() => address(page)).toMatch(/^\/\?job=/);
    await barLink(page, "/map").click();
    // The line that says a page is coming.
    const line = page.locator("body > div[aria-hidden=true][style*='z-index: 2147483647']");
    await expect(line).toHaveCount(1);
    await page.goBack();
    await expect.poll(() => address(page)).toBe("/");
    await expect(line).toHaveCount(0);
    await page.waitForTimeout(SLOW_MS + 500);
    expect(address(page)).toBe("/");
    expect(await sameDocument(page)).toBe(true);
    await expect(page.locator("#main").getByRole("article").first()).toBeVisible();
    await expect(page.locator("#board-panel h2")).toHaveCount(0);
  });

  test("opens the job again, and the next Back closes it", async ({ page }) => {
    await open(page, "/");
    await page.locator("[data-job] h3 button").nth(2).click();
    await expect.poll(() => address(page)).toMatch(/^\/\?job=/);
    const job = address(page);
    await expect(page.locator("#board-panel h2").first()).toBeVisible();
    await switchTo(page, "/companies");
    await page.goBack();
    await shows(page, job);
    await expect(page.locator("#board-panel h2").first()).toBeVisible();
    await page.goBack();
    await expect.poll(() => address(page)).toBe("/");
    await expect(page.locator("#board-panel h2")).toHaveCount(0);
    expect(await sameDocument(page)).toBe(true);
  });

  test("from a # place only scrolls, and the place itself is found again", async ({ page }) => {
    await open(page, "/");
    await switchTo(page, "/companies");
    const box = page.getByRole("searchbox").first();
    await page.evaluate(() => (document.querySelector("footer")!.id = "end"));
    await scrollTo(page, 200);
    await box.evaluate((input: HTMLInputElement) => (input.dataset.typed = "still here"));
    await page.evaluate(() => {
      const link = document.createElement("a");
      link.href = "#end";
      document.body.append(link);
      link.click();
      link.remove();
    });
    await expect.poll(() => place(page)).toBeGreaterThan(200);
    const end = await place(page);
    await page.goBack();
    await expect.poll(() => place(page)).toBe(200);
    await expect(box).toHaveAttribute("data-typed", "still here");
    await page.goForward();
    await expect.poll(() => place(page)).toBe(end);
    await switchTo(page, "/salaries");
    await page.goBack();
    await shows(page, "/companies#end");
    // Within the pixel that a page's odd height rounds to.
    await expect.poll(async () => Math.abs((await place(page)) - end)).toBeLessThanOrEqual(1);
    expect(await sameDocument(page)).toBe(true);
  });
});

test.describe("a normal page load instead", () => {
  test("to sign-in, and from it", async ({ page }) => {
    await open(page, "/");
    await page.getByRole("banner").getByRole("link", { name: "Sign in" }).click();
    await expect.poll(() => new URL(page.url()).pathname).toBe("/login");
    expect(await sameDocument(page)).toBe(false);
    await page.evaluate(() => void ((window as Marked).firstDocument = true));
    expect(await page.evaluate(() => "lightGo" in window)).toBe(false);
    await barLink(page, "/companies").click();
    await expect.poll(() => address(page)).toBe("/companies");
    expect(await sameDocument(page)).toBe(false);
  });

  test("without a connection", async ({ page, context }) => {
    await open(page, "/");
    await context.setOffline(true);
    await barLink(page, "/companies").click();
    const shown = () => page.evaluate(() => location.href).catch(() => "still leaving");
    await expect.poll(shown).toMatch(/^chrome-error:/);
    await context.setOffline(false);
  });

  test("when the page's script is gone", async ({ page }) => {
    await open(page, "/");
    let gone = true;
    page.on("request", (request) => {
      if (request.isNavigationRequest()) gone = false;
    });
    await page.route(/\/_l\/a\/p\d+\.[^/]+\.js$/, (route) =>
      gone ? route.fulfill({ status: 404, body: "gone" }) : route.continue(),
    );
    await barLink(page, "/salaries").click();
    await expect.poll(() => gone).toBe(false);
    await ready(page);
    expect(address(page)).toBe("/salaries");
    expect(await sameDocument(page)).toBe(false);
    await page.goBack();
    await expect.poll(() => address(page)).toBe("/");
    await expect(page.locator("#main").getByRole("article").first()).toBeVisible();
  });

  // The shared script every page of a release names (src/lean/app/build.ts).
  const OTHER = (html: string) =>
    html.replace(/(rel="?modulepreload"? href="?)[^" >]+/g, "$1/_l/a/c.another.js");

  test("to a page of another release, once", async ({ page }) => {
    await open(page, "/");
    await page.route("**/salaries", async (route) => {
      if (route.request().resourceType() !== "fetch") return route.continue();
      const answer = await route.fetch();
      await route.fulfill({ response: answer, body: OTHER(await answer.text()) });
    });
    const steps = await page.evaluate(() => history.length);
    await barLink(page, "/salaries").click();
    await expect.poll(() => address(page)).toBe("/salaries");
    await ready(page);
    expect(await sameDocument(page)).toBe(false);
    expect(await page.evaluate(() => history.length)).toBe(steps + 1);
  });

  test("not when only the browser's own copy of the page is of another release", async ({
    page,
  }) => {
    await open(page, "/");
    let asked = 0;
    await page.route("**/salaries", async (route) => {
      if (route.request().resourceType() !== "fetch") return route.continue();
      asked++;
      const answer = await route.fetch();
      const body = await answer.text();
      await route.fulfill({ response: answer, body: asked === 1 ? OTHER(body) : body });
    });
    await barLink(page, "/salaries").hover();
    await expect.poll(() => asked).toBe(2);
    await switchTo(page, "/salaries");
    expect(await sameDocument(page)).toBe(true);
    expect(asked).toBe(2);
  });
});
