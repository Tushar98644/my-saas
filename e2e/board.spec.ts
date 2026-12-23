import type { Locator, Page } from "@playwright/test";
import { expect, stubMap, test } from "./fixtures";
import { BOARD_JOBS, ENGINEER_REMOTE, NURSE_BERLIN } from "./fixtures/board-jobs";
import { signIn, subscribe, uniqueEmail } from "./helpers";

// What a visitor does on the job board, on the sample jobs in fixtures/board-jobs.ts.

const PER_PAGE = 20;

function header(page: Page): Locator {
  return page.getByRole("banner");
}

// The bar asks who is signed in once the page's script runs, so Sign in showing means the page answers to clicks.
async function open(page: Page, path: string) {
  await page.goto(path);
  await expect(header(page).getByRole("link", { name: "Sign in" })).toBeVisible();
}

// The jobs of the search itself, without the nearby roles under a short list.
function results(page: Page): Locator {
  return page.locator("#main").getByRole("article");
}

function filters(scope: Page | Locator): Locator {
  return scope.getByRole("complementary", { name: "Filters" });
}

function jobPanel(page: Page, title: string): Locator {
  return page.getByRole("complementary", { name: title, exact: true });
}

async function search(page: Page, what: string, where = "") {
  const form = page.getByRole("search");
  await form.getByLabel("What", { exact: true }).fill(what);
  await form.getByLabel("Where", { exact: true }).fill(where);
  await form.getByRole("button", { name: "Search" }).click();
}

function params(page: Page): Record<string, string> {
  return Object.fromEntries(new URL(page.url()).searchParams);
}

test.describe("a first visit", () => {
  test.use({ storageState: { cookies: [], origins: [] } });

  test("Otto offers to show the board once, waits for an answer, and never asks again @mobile", async ({
    page,
  }) => {
    const welcome = page.getByRole("dialog", { name: "Hi, I'm Otto." });
    await page.goto("/");
    await expect(welcome).toBeVisible();
    // Longer than the count of a tour someone asked for: this one starts only when told to.
    await page.waitForTimeout(4_000);
    await expect(welcome).toBeVisible();
    await welcome.getByRole("button", { name: "I'll look around myself" }).click();
    await expect(welcome).toBeHidden();

    await page.reload();
    await expect(results(page).first()).toBeVisible();
    await page.waitForTimeout(1_500);
    await expect(welcome).toBeHidden();
  });

  test("someone who comes for a search sees its jobs, not the welcome", async ({ page }) => {
    await page.goto("/?q=nurse");
    await expect(results(page).first()).toBeVisible();
    await page.waitForTimeout(1_500);
    await expect(page.getByRole("dialog")).toHaveCount(0);
  });
});

test.describe("finding a job", () => {
  test("the newest jobs are in the page itself, with no link to the post", async ({ page }) => {
    const answer = await page.request.get("/");
    const html = await answer.text();
    expect(html).toContain(NURSE_BERLIN.title);
    expect(html).toContain(ENGINEER_REMOTE.title);
    expect(html).not.toContain("greenhouse.io");
    const list = await (await page.request.get("/api/board")).text();
    expect(list).toContain(NURSE_BERLIN.title);
    expect(list).not.toContain("greenhouse.io");
  });

  test("a search and its filters stay in the address, and a reload brings them back", async ({
    page,
  }) => {
    await open(page, "/");
    await expect(results(page)).toHaveCount(PER_PAGE);
    await search(page, "nurse", "berlin");

    const title = page.getByRole("heading", { level: 1, name: "Nurse jobs in Berlin" });
    await expect(title).toBeVisible();
    await expect(results(page)).toHaveCount(2);
    expect(params(page)).toEqual({ q: "nurse", where: "berlin" });

    const pay = filters(page).getByRole("checkbox", { name: /^Shows the pay/ });
    await pay.click();
    await expect(pay).toBeChecked();
    await expect(results(page)).toHaveCount(1);
    await expect(results(page).getByRole("button", { name: NURSE_BERLIN.title })).toBeVisible();
    await expect.poll(() => params(page)).toEqual({ q: "nurse", where: "berlin", pay: "1" });

    await page.reload();
    await expect(title).toBeVisible();
    await expect(page.getByRole("search").getByLabel("What", { exact: true })).toHaveValue("nurse");
    await expect(page.getByRole("search").getByLabel("Where", { exact: true })).toHaveValue(
      "berlin",
    );
    await expect(pay).toBeChecked();
    await expect(results(page)).toHaveCount(1);

    await page.getByRole("button", { name: "Remove filter: Shows the pay" }).click();
    await expect(results(page)).toHaveCount(2);
    await expect(pay).not.toBeChecked();
    await expect.poll(() => params(page)).toEqual({ q: "nurse", where: "berlin" });
  });

  test("each filter keeps its own number while others go on", async ({ page }) => {
    for (const [path, picks] of [
      ["/", [/^Healthcare/, /^Shows the pay/]],
      ["/?q=nurse", [/^Senior/, /^Shows the pay/]],
      ["/companies", [/^Healthcare/, /^Shows the pay/]],
    ] as const) {
      await page.goto(path);
      const options = filters(page).getByRole("checkbox");
      await expect(options.first()).toBeVisible();
      await page.waitForLoadState("networkidle");
      const heading = page
        .locator("main")
        .getByText(/^[\d,]+ (open )?(jobs?|compan(y|ies))/)
        .first();
      const [numbers, all] = [await options.allInnerTexts(), await heading.innerText()];
      for (const pick of picks) {
        await filters(page).getByRole("checkbox", { name: pick }).first().click();
        await expect(filters(page).getByRole("checkbox", { name: pick }).first()).toBeChecked();
        await page.waitForLoadState("networkidle");
        expect(await options.allInnerTexts(), `${path}, ${pick}`).toEqual(numbers);
      }
      await expect(heading).not.toHaveText(all);
    }
  });

  test("a group of kinds of work is one choice, and its arrow opens the kinds inside", async ({
    page,
  }) => {
    await page.goto("/");
    const choice = (name: RegExp) => filters(page).getByRole("checkbox", { name });
    const group = choice(/^Software, IT and data/);
    await expect(choice(/^Software and IT/)).toHaveCount(0);
    await group.click();
    await expect(group).toBeChecked();
    await expect.poll(() => params(page)).toEqual({ role: "tech" });

    await filters(page).getByRole("button", { name: "What is in Software, IT and data" }).click();
    await expect(choice(/^Software and IT/)).toBeChecked();
    await choice(/^Data and AI/).click();
    await expect(group).toHaveAttribute("aria-checked", "mixed");
    await expect.poll(() => params(page)).toEqual({ role: "engineering,product" });

    await group.click();
    await expect.poll(() => params(page)).toEqual({ role: "tech" });
    await page.getByRole("button", { name: "Remove filter: Software, IT and data" }).click();
    await expect.poll(() => params(page)).toEqual({});
  });

  test("a job opens beside the list, keeps its own address, and Back closes it", async ({
    page,
  }) => {
    await open(page, "/?q=nurse");
    await results(page).getByRole("button", { name: NURSE_BERLIN.title }).click();

    const panel = jobPanel(page, NURSE_BERLIN.title);
    await expect(panel.getByRole("heading", { level: 2, name: NURSE_BERLIN.title })).toBeVisible();
    await expect(panel.getByText("Harbour Clinic", { exact: true }).first()).toBeVisible();
    await expect(panel.getByRole("definition").filter({ hasText: "48" }).first()).toBeVisible();
    await expect(panel.getByRole("definition").filter({ hasText: "On-site" })).toBeVisible();
    await expect(panel.getByRole("button", { name: "Get the apply link" })).toBeVisible();
    const { job } = params(page);
    expect(job).toMatch(/^[0-9a-f-]{36}$/);
    const shared = page.url();

    await page.goBack();
    await expect(panel).toHaveCount(0);
    expect(params(page)).toEqual({ q: "nurse" });
    await expect(results(page)).toHaveCount(3);

    // The link someone was sent opens the same job.
    await page.goto(shared);
    await expect(panel).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
    expect(params(page)).toEqual({ q: "nurse" });
  });

  test("the apply link is on Pro, and a visitor is asked to sign in for it", async ({ page }) => {
    await open(page, "/?q=nurse");
    await results(page).getByRole("button", { name: NURSE_BERLIN.title }).click();
    await jobPanel(page, NURSE_BERLIN.title)
      .getByRole("button", { name: "Get the apply link" })
      .click();

    const sheet = page.getByRole("dialog", { name: "Get Pro" });
    await expect(
      sheet.getByText("Get the apply link for this job at Harbour Clinic"),
    ).toBeVisible();
    await expect(sheet.getByRole("radio", { name: /^1 month/ })).toBeChecked();
    await expect(sheet.getByRole("button", { name: /^Get Pro for \$\d+$/ })).toBeVisible();
    await sheet.getByRole("button", { name: "Close" }).click();
    await expect(sheet).toBeHidden();
    await expect(jobPanel(page, NURSE_BERLIN.title)).toBeVisible();
  });

  test("the next page of jobs opens with a free account, at its own address", async ({ page }) => {
    await open(page, "/");
    const pages = page.getByRole("navigation", { name: "Pages" });
    const number = (n: number) =>
      pages.getByRole("button", { name: `Page ${n} of 2`, exact: true });
    await expect(number(1)).toHaveAttribute("aria-current", "page");
    await pages.getByRole("button", { name: "Next", exact: true }).click();
    await expect(number(2)).toHaveAttribute("aria-current", "page");
    await expect.poll(() => params(page)).toEqual({ page: "2" });
    await expect(page.getByText("Pages 2 to 120 are free with an account")).toBeVisible();
    await expect(page.getByRole("link", { name: "Create a free account" })).toBeVisible();
    await signIn(page);
    await page.reload();
    await expect(number(2)).toHaveAttribute("aria-current", "page");
    await expect(results(page)).toHaveCount(BOARD_JOBS.length - PER_PAGE);
    await number(1).click();
    await expect(number(1)).toHaveAttribute("aria-current", "page");
    await expect(results(page)).toHaveCount(PER_PAGE);
  });

  test("a search with no jobs says so and offers a way on", async ({ page }) => {
    await open(page, "/?q=zzyqxv");
    await expect(page.getByText("No jobs match all of these.")).toBeVisible();
    await expect(page.getByText("Try a shorter title, a skill or another place.")).toBeVisible();
    await expect(results(page)).toHaveCount(0);
  });
});

test.describe("companies, places and pay", () => {
  test("a company is found by name, and its page lists its jobs", async ({ page }) => {
    await open(page, "/companies");
    const list = page.getByRole("region", { name: "Companies", exact: true });
    await expect(list.getByRole("listitem")).toHaveCount(3);
    await page.getByRole("searchbox", { name: "Find a company by name" }).fill("harbour");
    await expect(list.getByRole("listitem")).toHaveCount(1);
    await expect.poll(() => params(page)).toEqual({ q: "harbour" });

    await list.getByRole("link", { name: /Harbour Clinic/ }).click();
    await expect(page).toHaveURL((url) => url.pathname === "/company/harbour-clinic");
    await expect(page.getByRole("heading", { level: 1, name: "Harbour Clinic" })).toBeVisible();
    const jobs = page.getByRole("region", { name: "Jobs", exact: true });
    await expect(jobs.getByRole("article")).toHaveCount(3);
    await jobs.getByRole("button", { name: NURSE_BERLIN.title }).click();
    await expect(jobPanel(page, NURSE_BERLIN.title)).toBeVisible();
  });

  test("under the companies, a letter for each page of the A to Z directory", async ({ page }) => {
    await open(page, "/companies");
    const letters = page.getByRole("navigation", { name: "Companies by letter" });
    await expect(letters.getByRole("link")).toHaveCount(27);
    await expect(letters.getByRole("link", { name: "H", exact: true })).toHaveAttribute(
      "href",
      "/companies/a-z/h",
    );
  });

  test("a company that has no open jobs points to the others", async ({ page }) => {
    await open(page, "/company/no-such-company");
    await expect(
      page.getByRole("heading", { level: 1, name: "No open jobs here right now" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "See who is hiring" })).toHaveAttribute(
      "href",
      "/companies",
    );
  });

  test("a city picked from the map's list opens beside the map, then on its own page", async ({
    page,
  }) => {
    await stubMap(page);
    await open(page, "/map");
    const places = page.getByRole("complementary", { name: "Places" });
    await expect(places.getByRole("listitem")).toHaveCount(6);
    await places.getByRole("link", { name: /^Berlin/ }).click();

    const berlin = page.getByRole("complementary", { name: "Berlin" });
    await expect(berlin.getByRole("heading", { level: 2, name: "Berlin" })).toBeVisible();
    await expect(berlin.getByRole("link", { name: /Harbour Clinic/ }).first()).toBeVisible();
    expect(params(page)).toEqual({ city: "berlin" });
    await page.reload();
    await expect(berlin.getByRole("heading", { level: 2, name: "Berlin" })).toBeVisible();

    await berlin.getByRole("link", { name: /^See .*Berlin/ }).click();
    await expect(page).toHaveURL((url) => url.pathname === "/map/berlin");
    await expect(page.getByRole("heading", { level: 1, name: "Jobs in Berlin" })).toBeVisible();
    await expect(
      page.getByRole("region", { name: "Jobs", exact: true }).getByRole("button", {
        name: NURSE_BERLIN.title,
      }),
    ).toBeVisible();
  });

  test("a place typed on the map shows its cities, or the job list when the map has none", async ({
    page,
  }) => {
    await stubMap(page);
    await open(page, "/map");
    const places = page.getByRole("complementary", { name: "Places" });
    await expect(places.getByRole("listitem")).toHaveCount(6);
    const where = page.getByRole("combobox", { name: "City or country" });

    await where.fill("Germany");
    await where.press("Enter");
    await expect(places.getByRole("button", { name: "Remove Germany" })).toBeVisible();
    await expect(places.getByRole("listitem")).toHaveCount(1);
    expect(params(page)).toEqual({ country: "DE" });

    await places.getByRole("button", { name: "Remove Germany" }).click();
    await expect(places.getByRole("listitem")).toHaveCount(6);
    await where.fill("Nairobi");
    await where.press("Enter");
    await expect(page).toHaveURL((url) => url.pathname === "/");
    // The list writes its words in small letters once it has loaded.
    await expect.poll(() => params(page)).toEqual({ where: "nairobi" });
    await expect(page.getByRole("heading", { level: 1, name: "Jobs in Nairobi" })).toBeVisible();

    // A title and a place in one go: both count.
    await page.goto("/map");
    await expect(places.getByRole("listitem")).toHaveCount(6);
    await page.getByRole("combobox", { name: "Job title" }).fill("nurse");
    await where.fill("Germany");
    await where.press("Enter");
    await expect.poll(() => params(page)).toEqual({ q: "nurse", country: "DE" });
  });

  test("the pay for a job shows what its posts say, and leads to them", async ({ page }) => {
    await open(page, "/salaries");
    await page.getByRole("combobox", { name: "Job title" }).fill("nurse");
    await page.getByRole("button", { name: "See pay" }).click();
    const posted = page.getByRole("region", { name: /what the posts say they pay$/ });
    await expect(posted).toBeVisible();
    await posted.getByRole("link", { name: new RegExp(NURSE_BERLIN.title) }).click();
    await expect(page).toHaveURL((url) => url.pathname === "/" && url.searchParams.has("job"));
    await expect(jobPanel(page, NURSE_BERLIN.title)).toBeVisible();
  });

  test("a tool is found by a word for it", async ({ page }) => {
    await open(page, "/free-tools");
    const find = page.getByRole("searchbox", { name: "Find a tool" });
    await find.fill("scam");
    await expect(page.getByText(/^\d+ tools? found$/)).toBeVisible();
    const tool = page.getByRole("main").getByRole("link", { name: /^Is this job a scam\?/ });
    await expect(tool).toBeVisible();

    await find.fill("zzyqxv");
    await expect(page.getByText("No tool matches “zzyqxv”.")).toBeVisible();
    await find.fill("scam");
    await tool.click();
    await expect(page).toHaveURL((url) => url.pathname === "/is-this-job-a-scam");
    await expect(
      page.getByRole("heading", { level: 1, name: "Is this job a scam?" }),
    ).toBeVisible();
  });
});

test.describe("windows over the board", () => {
  test("Escape closes the apply window first, then the job", async ({ page }) => {
    await open(page, "/?q=nurse");
    await results(page).getByRole("button", { name: NURSE_BERLIN.title }).click();
    const panel = jobPanel(page, NURSE_BERLIN.title);
    await panel.getByRole("tab", { name: "Apply" }).click();
    await panel.getByRole("button", { name: "See how the extension works" }).click();
    const apply = page.getByRole("dialog", { name: /^Otto for Chrome filling Harbour Clinic/ });
    await expect(apply).toContainText("Maya Chen");
    await page.keyboard.press("Escape");
    await expect(apply).toHaveCount(0);
    await expect(panel).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(panel).toHaveCount(0);
  });

  test("Otto's tour starts from its button, pauses, plays on and closes", async ({ page }) => {
    await open(page, "/");
    await page.getByRole("region", { name: "Otto's tip" }).getByRole("button").click();
    const tour = page.getByRole("region", { name: "Otto's tour" });
    await expect(page.getByText("Every job here is real")).toBeVisible();
    await tour.getByRole("button", { name: "Pause" }).click();
    await expect(tour).toContainText("Paused");
    await tour.getByRole("button", { name: "Play" }).click();
    // He types his search into the real box.
    await expect(page.getByRole("search").getByLabel("What", { exact: true })).toHaveValue(
      "product designer",
    );
    await page.keyboard.press("Escape");
    await expect(tour).toHaveCount(0);
  });

  test("a job alert opens on the search's words, and one made before signing in is saved", async ({
    page,
  }) => {
    await signIn(page);
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/dashboard/);
    await page.goto("/?q=nurse");
    await page.getByRole("button", { name: "Job alert", exact: true }).click();
    const alert = page.getByRole("dialog", { name: "What job are you looking for?" });
    await expect(alert.getByRole("combobox", { name: "Role" })).toHaveValue("nurse");
    await alert.getByRole("combobox", { name: "Role" }).fill("");
    await alert.getByRole("button", { name: "Start job alert" }).click();
    await expect(alert.getByRole("alert")).toHaveText("Type a job title first.");
    await page.keyboard.press("Escape");
    await expect(alert).toHaveCount(0);

    await page.evaluate(() => {
      const role = { title: "data analyst", family: null, occupation: null };
      const choice = { role, level: "mid", place: "anywhere", remote: false };
      localStorage.setItem("board-alert", JSON.stringify({ at: Date.now(), choice }));
    });
    await page.goto("/?q=nurse&alert=1");
    const saved = page.getByRole("dialog", { name: "Your job alert is saved" });
    await expect(saved).toContainText("Data analyst.");
    expect(params(page)).toEqual({ q: "nurse" });
    await saved.getByRole("button", { name: "Done" }).click();
    await expect(saved).toHaveCount(0);

    // What was saved is there the next time it opens.
    await page.goto("/");
    await page.getByRole("button", { name: "Job alert", exact: true }).click();
    await expect(alert.getByRole("combobox", { name: "Role" })).toHaveValue("data analyst");
    await expect(alert.getByRole("radio", { name: "Mid-level" })).toBeChecked();
  });

  test("picking an order leaves the saved jobs for the board's own list", async ({ page }) => {
    await signIn(page);
    await subscribe(page, "pro", "month");
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/dashboard/);
    await page.goto("/");
    const saved = page.waitForResponse((res) => res.request().method() === "PUT");
    await results(page).getByRole("button", { name: /^Save/ }).first().click();
    expect((await saved).ok()).toBe(true);
    await page.getByRole("button", { name: /^Saved/ }).click();
    await expect(results(page)).toHaveCount(1);
    await page.getByRole("group", { name: "Sort" }).getByRole("button", { name: "Newest" }).click();
    await expect(results(page)).toHaveCount(PER_PAGE);
  });
});

test.describe("signing in from the board", () => {
  test("Sign in comes back to the board, signed in", async ({ page }) => {
    const email = uniqueEmail("board");
    await open(page, "/");
    await header(page).getByRole("link", { name: "Sign in" }).click();
    await expect(page).toHaveURL(
      (url) => url.pathname === "/login" && url.searchParams.get("next") === "/",
    );
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByRole("button", { name: "Email me a code" }).click();
    const code = await page
      .getByText(/Dev mode: your code is/)
      .locator("strong")
      .textContent();
    await page.getByLabel("6-digit code").fill(code ?? "");

    await expect(page).toHaveURL((url) => url.pathname === "/");
    await expect(header(page).getByRole("button", { name: `Account, ${email}` })).toBeVisible();
    // Best fit needs a resume of their own.
    await page
      .getByRole("group", { name: "Sort" })
      .getByRole("button", { name: "Best fit" })
      .click();
    const ask = page.getByRole("dialog", { name: "Sort by fit" });
    await expect(ask.getByText("Add your resume to sort by fit.")).toBeVisible();
    await expect(ask.getByRole("link", { name: "Add my resume" })).toHaveAttribute(
      "href",
      "/dashboard",
    );
  });
});

test.describe("when something goes wrong", () => {
  const toasts = (page: Page) => page.getByRole("region", { name: "Notifications" });

  test("a search that didn't load says so, and loads when tried again", async ({ page }) => {
    await open(page, "/");
    let down = true;
    await page.route("**/api/board?*", (route) =>
      down ? route.fulfill({ status: 500, json: { ok: false } }) : route.fallback(),
    );
    await search(page, "nurse");
    const failed = page.getByRole("alert").filter({ hasText: "Jobs didn't load." });
    await expect(failed).toBeVisible();
    await expect(results(page)).toHaveCount(0);
    down = false;
    await failed.getByRole("button", { name: "Try again" }).click();
    await expect(results(page).first()).toBeVisible();
    await expect(failed).toBeHidden();
  });

  test("a bookmark that didn't save is put back, and signing out leaves none behind", async ({
    page,
  }) => {
    const { email } = await signIn(page);
    await subscribe(page, "pro", "month");
    // The board asks who is signed in only in a browser that has been.
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/dashboard/);
    await page.goto("/");
    const marks = results(page).getByRole("button", { name: /^(Save|Remove|Unsave)/ });
    const first = marks.first();
    const saved = page.waitForResponse((res) => res.request().method() === "PUT");
    await first.click();
    expect((await saved).ok()).toBe(true);
    await expect(first).toHaveAttribute("aria-pressed", "true");

    await page.route("**/api/jobs/saved/*", (route) => route.fulfill({ status: 500, json: {} }));
    const second = marks.nth(1);
    await second.click();
    await expect(toasts(page)).toContainText("That didn't save. Try again.");
    await expect(second).toHaveAttribute("aria-pressed", "false");
    await expect(first).toHaveAttribute("aria-pressed", "true");

    await header(page)
      .getByRole("button", { name: `Account, ${email}` })
      .click();
    await page.getByRole("menuitem", { name: "Sign out" }).click();
    await expect(header(page).getByRole("link", { name: "Sign in" })).toBeVisible();
    await expect(marks).toHaveCount(0);
  });

  test("a slow bookmark that fails is put back on its own job, not on the one opened since", async ({
    page,
  }) => {
    await signIn(page);
    await subscribe(page, "pro", "month");
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/dashboard/);
    await page.goto("/");
    const rows = results(page);
    const marks = rows.getByRole("button", { name: /^(Save|Remove|Unsave)/ });
    await expect(marks.first()).toBeVisible();
    let fail = () => {};
    const held = new Promise<void>((resolve) => (fail = resolve));
    await page.route("**/api/jobs/saved/*", async (route) => {
      await held;
      await route.fulfill({ status: 500, json: {} });
    });
    const names = rows.getByRole("heading", { level: 3 }).getByRole("button");
    await names.nth(0).click();
    const panel = page.getByRole("complementary", { name: await names.nth(0).innerText() });
    await panel.getByRole("button", { name: /^(Save|Remove|Unsave)/ }).click();
    await expect(marks.nth(0)).toHaveAttribute("aria-pressed", "true");
    await names.nth(1).click();
    fail();
    await expect(toasts(page)).toContainText("That didn't save. Try again.");
    await expect(marks.nth(0)).toHaveAttribute("aria-pressed", "false");
    await expect(marks.nth(1)).toHaveAttribute("aria-pressed", "false");
  });

  test("a search leaves the address's other names alone, and a reload keeps the place in its list", async ({
    page,
  }) => {
    await open(page, "/?q=driver&utm_source=mail&alert=kept");
    await expect(results(page)).toHaveCount(PER_PAGE);
    expect(params(page)).toEqual({ q: "driver", utm_source: "mail", alert: "kept" });
    const top = () =>
      results(page)
        .last()
        .evaluate((row) => {
          let el = row.parentElement;
          while (el && el.scrollTop === 0) el = el.parentElement;
          return Math.round(el?.scrollTop ?? 0);
        });
    await results(page).last().scrollIntoViewIfNeeded();
    await expect.poll(top).toBeGreaterThan(200);
    const was = await top();
    await page.waitForTimeout(500);
    await page.reload();
    await expect(results(page)).toHaveCount(PER_PAGE);
    await expect.poll(async () => Math.abs((await top()) - was)).toBeLessThan(40);
  });

  test("offline, a search says it didn't load, and works once the connection is back", async ({
    page,
    context,
  }) => {
    await open(page, "/");
    await context.setOffline(true);
    await search(page, "nurse");
    const failed = page.getByRole("alert").filter({ hasText: "Jobs didn't load." });
    await expect(failed).toBeVisible();
    await context.setOffline(false);
    await expect(results(page)).toHaveCount(3);
    await expect(failed).toBeHidden();
  });

  test("pay that didn't load is asked for again by the same words", async ({ page }) => {
    await open(page, "/salaries");
    let down = true;
    await page.route("**/api/board/salaries?*", (route) =>
      down ? route.fulfill({ status: 500, json: { ok: false } }) : route.fallback(),
    );
    await page.getByRole("combobox", { name: "Job title" }).fill("nurse");
    await page.getByRole("button", { name: "See pay" }).click();
    await expect(page.getByRole("alert")).toBeVisible();
    down = false;
    await page.getByRole("button", { name: "See pay" }).click();
    await expect(page.getByRole("region", { name: /what the posts say they pay$/ })).toBeVisible();
  });

  test("a job's address on a company's page opens a job that is not in its list", async ({
    page,
  }) => {
    await open(page, "/");
    await results(page).getByRole("button", { name: ENGINEER_REMOTE.title }).first().click();
    const job = params(page).job!;
    await open(page, `/company/harbour-clinic?job=${job}`);
    await expect(jobPanel(page, ENGINEER_REMOTE.title)).toBeVisible();

    await page.goto("/company/harbour-clinic?job=no-such-job");
    await expect.poll(() => params(page)).toEqual({});
  });

  test("a job opened again asks the server nothing again", async ({ page }) => {
    await open(page, "/");
    const asked: string[] = [];
    let answered = 0;
    const ofJob = (request: { url(): string }) =>
      /^\/api\/board\/.+\/(post|more)$/.test(new URL(request.url()).pathname);
    page.on("request", (request) => ofJob(request) && asked.push(request.url()));
    page.on("requestfinished", (request) => ofJob(request) && answered++);
    const names = results(page).getByRole("heading", { level: 3 }).getByRole("button");
    // Reads a job down to its end, where the others like it are asked for.
    const read = async (at: number) => {
      const name = await names.nth(at).innerText();
      await names.nth(at).click();
      await jobPanel(page, name).hover();
      await page.mouse.wheel(0, 5_000);
    };
    // A job left before its answer came is asked again, so each is waited for.
    for (const at of [0, 1]) {
      await read(at);
      await expect
        .poll(async () => {
          await page.mouse.wheel(0, 5_000);
          return answered;
        })
        .toBe(at + 1);
    }
    await read(0);
    await page.waitForTimeout(1_500);
    // Only the others like each: a job's first lines came with the list.
    expect(asked.map((url) => url.split("/").at(-1))).toEqual(["more", "more"]);
    expect(new Set(asked).size).toBe(2);
  });
});

test.describe("on a 390px phone", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("search, filter and read a job in sheets over the list @mobile", async ({ page }) => {
    await page.goto("/");
    await expect(results(page)).toHaveCount(PER_PAGE);
    // The menu and filter buttons answer only once the page's script runs, so an early press is tried again.
    const filterSheet = page.getByRole("dialog", { name: "Filters" });
    await expect(async () => {
      await search(page, "nurse");
      await expect(
        page.getByRole("heading", { level: 1, name: "Nurse jobs", exact: true }),
      ).toBeVisible({ timeout: 2_000 });
    }).toPass();
    await expect(results(page)).toHaveCount(3);

    await page.getByRole("button", { name: /^Filters/ }).click();
    await filters(filterSheet)
      .getByRole("checkbox", { name: /^Shows the pay/ })
      .click();
    await filterSheet.getByRole("button", { name: "Show 1 job" }).click();
    await expect(filterSheet).toBeHidden();
    await expect(results(page)).toHaveCount(1);

    await results(page).getByRole("button", { name: NURSE_BERLIN.title }).click();
    const sheet = page.getByRole("dialog", { name: NURSE_BERLIN.title });
    await expect(sheet.getByRole("button", { name: "Get the apply link" })).toBeVisible();
    await sheet.getByRole("button", { name: "Back to jobs" }).click();
    await expect(sheet).toBeHidden();
    await expect(results(page)).toHaveCount(1);
    expect(params(page)).toEqual({ q: "nurse", pay: "1" });
  });
});
