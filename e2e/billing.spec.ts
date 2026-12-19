import type { Locator, Page } from "@playwright/test";
import {
  BILLING_INTERVALS,
  PLANS,
  PRICES_USD,
  type BillingInterval,
  type PaidPlanId,
  type PlanId,
} from "@/config/plans";
import type { PromoResponse } from "@/lib/api/types";
import { planPrice, threeMonthSavingsUsd } from "@/lib/billing/prices";
import { expect, test } from "./fixtures";
import { NURSE_BERLIN } from "./fixtures/board-jobs";
import { signIn, subscribe, uniqueEmail } from "./helpers";

// Dates are shown in the browser's time zone, so both sides use UTC.
test.use({ timezoneId: "UTC" });

const landing = (plan: PaidPlanId) => `/account?checkout=success&plan=${plan}`;
const PERIODS: Record<BillingInterval, string> = {
  "2week": "2 weeks",
  month: "1 month",
  "3month": "3 months",
};
const price = (interval: BillingInterval) => `$${PRICES_USD.pro[interval]}`;
const upgradeLink = (plan: PaidPlanId, interval: BillingInterval) =>
  `/account?upgrade=1&plan=${plan}&interval=${interval}`;
const switchedTo = (plan: PaidPlanId) =>
  `You're on ${PLANS[plan].name} now. Your new limits apply straight away.`;
const UPGRADE = "Upgrade to Pro";
const SAVED = `$${threeMonthSavingsUsd("pro")}`;
// The account page's offer of the 3-month length, shown on a monthly plan.
const LONGER = `Pay every 3 months instead: ${planPrice("pro", "3month")}, ${SAVED} less than paying monthly.`;

type CheckoutRequest = { plan: PaidPlanId; interval: BillingInterval; next?: string };

// Every checkout the page asks for, in order, so a test can tell a confirmation step from a charge.
function watchCheckouts(page: Page): CheckoutRequest[] {
  const seen: CheckoutRequest[] = [];
  page.on("request", (request) => {
    if (
      request.method() === "POST" &&
      new URL(request.url()).pathname === "/api/billing/checkout"
    ) {
      seen.push(request.postDataJSON() as CheckoutRequest);
    }
  });
  return seen;
}

// Checkout ends with a full page load of this address; the page then tidies its query away.
async function landsOn(page: Page, path: string, act: () => Promise<void>) {
  const target = new URL(path, "http://localhost");
  await Promise.all([
    page.waitForURL((url) => url.pathname === target.pathname && url.search === target.search, {
      waitUntil: "commit",
    }),
    act(),
  ]);
}

// A fresh account on Pro for that long, the way mock checkout leaves it.
async function signedInOnPro(page: Page, interval: BillingInterval) {
  await signIn(page);
  expect(await subscribe(page, "pro", interval)).toBe(landing("pro"));
}

const planPanel = (page: Page) => page.getByRole("tabpanel", { name: "Plan & billing" });
const panelTitles = (page: Page) => planPanel(page).getByRole("heading", { level: 2 });
const planSummary = (page: Page) => page.getByRole("region", { name: /^Your plan: / });
const yourPlan = (page: Page, plan: PlanId) =>
  page.getByRole("heading", { level: 2, name: `Your plan: ${PLANS[plan].name}`, exact: true });
// Everything that opens the billing portal, which mock billing turns into a cancel.
const portalButtons = (page: Page) =>
  planPanel(page).getByRole("button", {
    name: /^(Cancel (trial|plan)|Resume (trial|plan)|Update card)$/,
  });
const TEST_MODE_PAID = "Cancelling or updating your card switches you back to Free.";

// Sales pages trust a hint the app leaves once it has read the account, as after a real sign-in.
async function openAccount(page: Page, plan: PlanId) {
  await page.goto("/account");
  await expect(yourPlan(page, plan)).toBeVisible();
}

// The radios are visually hidden inside their labels, so a person clicks the label.
async function pick(scope: Page | Locator, name: string | RegExp) {
  const radio = scope.getByRole("radio", { name });
  await radio.locator("..").click();
  await expect(radio).toBeChecked();
}

const proSheet = (page: Page) => page.getByRole("dialog", { name: "Get Pro" });

// The sign-in form of the page it is on, with the code dev mode shows.
async function signInHere(page: Page, email: string) {
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
  const code = await page
    .getByText(/Dev mode: your code is/)
    .locator("strong")
    .textContent();
  if (!code) throw new Error("The dev code is not on the page");
  await page.getByLabel("6-digit code").fill(code);
}

const toasts = (page: Page) => page.getByRole("region", { name: "Notifications" });

test.describe("pricing page", () => {
  test("shows Free and Pro, and each length's price, with no trial @mobile", async ({ page }) => {
    await page.goto("/pricing");
    const main = page.getByRole("main");
    await expect(main.getByRole("heading", { level: 2, name: "Free", exact: true })).toBeVisible();
    await expect(main.getByText("$0", { exact: true })).toBeVisible();
    await expect(main.getByRole("link", { name: "Browse jobs" })).toHaveAttribute("href", "/");
    await expect(main.getByRole("heading", { level: 2, name: "Pro", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "Max", exact: true })).toHaveCount(0);
    await expect(main.getByText(/trial/i)).toHaveCount(0);

    const lengths = main.getByRole("group", { name: "How long do you need it?" });
    await expect(lengths.getByRole("radio")).toHaveCount(BILLING_INTERVALS.length);
    await expect(lengths.getByRole("radio", { name: /^1 month/ })).toBeChecked();
    await expect(lengths.getByText(`Save ${SAVED}`)).toBeVisible();
    for (const interval of ["3month", "2week", "month"] as const) {
      // A press before the page's script runs is tried again.
      await expect(async () => {
        await pick(lengths, new RegExp(`^${PERIODS[interval]}`));
        await expect(
          main.getByRole("button", { name: `Get Pro for ${PERIODS[interval]}` }),
        ).toBeVisible({ timeout: 1_000 });
      }).toPass();
      await expect(main.getByText(new RegExp(`^\\${price(interval)} `))).toBeVisible();
    }
  });

  test("a ?code= link shows what the code takes off, and an unknown code shows nothing", async ({
    page,
  }) => {
    // The offer comes from the payment provider, which e2e can't reach, so its answer is written here.
    const promo: NonNullable<PromoResponse["promo"]> = {
      code: "SAVE20",
      off: { kind: "percent", percent: 20, capCents: null },
      cycles: 1,
      interval: "month",
      plans: [{ plan: "pro", interval: null }],
      trial: null,
      expiresAt: null,
      customers: "any",
    };
    await page.route("**/api/billing/promo?*", (route) => {
      const known = new URL(route.request().url()).searchParams.get("code") === promo.code;
      return route.fulfill({ json: { ok: true, promo: known ? promo : null } });
    });
    const line = page.getByText("Code SAVE20: 20% off Pro for your first month.");
    await page.goto("/pricing?code=save20");
    await expect(line).toBeVisible();
    // The cookie the link left keeps the line on the next visit, with no code in the address.
    await page.goto("/pricing");
    await expect(line).toBeVisible();

    const asked = page.waitForResponse(/\/api\/billing\/promo\?code=NOSUCH/);
    await page.goto("/pricing?code=nosuch");
    await asked;
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    await expect(page.getByText(/^Code /)).toHaveCount(0);
  });

  test("a visitor picks 3 months, signs in, and comes back to the same choice and checkout", async ({
    page,
  }) => {
    const checkouts = watchCheckouts(page);
    await page.goto("/pricing");
    await expect(page.getByRole("banner").getByRole("link", { name: "Sign in" })).toBeVisible();
    await pick(page.getByRole("main"), /^3 months/);
    await page.getByRole("button", { name: "Get Pro for 3 months" }).click();

    const sheet = proSheet(page);
    await expect(sheet.getByRole("radio", { name: /^3 months/ })).toBeChecked();
    await sheet.getByRole("button", { name: "Sign in to get Pro" }).click();
    await expect(page).toHaveURL((url) => url.pathname === "/login");
    await signInHere(page, uniqueEmail("pricing"));

    await expect(page).toHaveURL((url) => url.pathname === "/pricing" && url.search === "");
    await expect(page.getByRole("banner").getByRole("button", { name: "Get Pro" })).toBeVisible();
    // next dev runs each effect twice, which closes the sheet sign-in has just reopened (a build keeps it open).
    // A full load of the address sign-in returns to isn't touched by that.
    await page.goto("/pricing?pro=3month");
    await expect(sheet.getByRole("radio", { name: /^3 months/ })).toBeChecked();
    await expect(page).toHaveURL((url) => url.pathname === "/pricing" && url.search === "");
    expect(checkouts).toEqual([]);

    await sheet.getByRole("button", { name: `Continue, ${price("3month")}` }).click();
    // Mock billing needs no card. The pricing page has nothing to go back to, so it ends on the account page.
    await expect(yourPlan(page, "pro")).toBeVisible();
    await expect(page.getByText(switchedTo("pro"))).toBeVisible();
    await expect(planSummary(page).getByText("/3 months", { exact: true })).toBeVisible();
    expect(checkouts).toEqual([{ plan: "pro", interval: "3month", next: "/pricing" }]);
  });

  test("someone on Pro has nothing more to buy", async ({ page }) => {
    await signedInOnPro(page, "3month");
    // A sales page asks who is signed in only in a browser that has opened the app signed in.
    await openAccount(page, "pro");
    const checkouts = watchCheckouts(page);
    await page.goto("/pricing");
    await expect(page.getByRole("banner").getByRole("link", { name: "Saved jobs" })).toBeVisible();
    await expect(page.getByRole("banner").getByRole("button", { name: "Get Pro" })).toHaveCount(0);
    await page.getByRole("button", { name: "Get Pro for 1 month" }).click();
    await expect(proSheet(page).getByText(/^You're already on Pro\./)).toBeVisible();
    await expect(proSheet(page).getByRole("button", { name: /^Continue/ })).toHaveCount(0);

    await page.goto(upgradeLink("pro", "month"));
    await expect(yourPlan(page, "pro")).toBeVisible();
    expect(checkouts).toEqual([]);
  });
});

test.describe("Pro on the job board", () => {
  test("a visitor who signs in for an apply link comes back to that job, and Pro opens it", async ({
    page,
  }) => {
    const checkouts = watchCheckouts(page);
    await page.goto("/?q=nurse");
    await expect(page.getByRole("banner").getByRole("link", { name: "Sign in" })).toBeVisible();
    await page.getByRole("button", { name: NURSE_BERLIN.title }).click();
    const panel = page.getByRole("complementary", { name: NURSE_BERLIN.title });
    await panel.getByRole("button", { name: "Get the apply link" }).click();
    await proSheet(page).getByRole("button", { name: "Sign in to get Pro" }).click();
    await expect(page).toHaveURL((url) => url.pathname === "/login");
    await signInHere(page, uniqueEmail("apply"));

    await expect(page).toHaveURL(
      (url) =>
        url.pathname === "/" &&
        url.searchParams.get("q") === "nurse" &&
        url.searchParams.has("job") &&
        !url.searchParams.has("pro"),
    );
    // next dev closes the reopened sheet (see the pricing page's test), so the link is pressed again.
    await panel.getByRole("button", { name: "Get the apply link" }).click();
    await expect(proSheet(page).getByRole("radio", { name: /^2 weeks/ })).toBeChecked();
    await proSheet(page)
      .getByRole("button", { name: `Continue, ${price("2week")}` })
      .click();
    await expect(
      panel.getByRole("button", { name: "Apply on Harbour Clinic's site" }),
    ).toBeVisible();
    expect(checkouts).toHaveLength(1);
    expect(checkouts[0]).toMatchObject({ plan: "pro", interval: "2week" });

    // Saving is on Pro too.
    const save = page.waitForResponse(
      (response) =>
        response.request().method() === "PUT" && response.url().includes("/api/jobs/saved/"),
    );
    await panel.getByRole("button", { name: "Save", exact: true }).click();
    expect((await save).ok()).toBe(true);
  });

  test("the bar's Saved link opens the jobs a Pro person saved", async ({ page }) => {
    await signedInOnPro(page, "month");
    const found = await page.request.get("/api/board?q=registered+nurse");
    const id = /"id":"([0-9a-f-]{36})","title":"Registered Nurse"/.exec(await found.text())?.[1];
    expect((await page.request.put(`/api/jobs/saved/${id}`)).ok()).toBe(true);

    await openAccount(page, "pro");
    await page.goto("/companies");
    await page.getByRole("banner").getByRole("link", { name: "Saved jobs" }).click();
    await expect(page).toHaveURL((url) => url.pathname === "/" && url.search === "?saved=1");
    const list = page.getByRole("region", { name: "Jobs", exact: true });
    await expect(list.getByText("1 saved")).toBeVisible();
    await expect(list.getByRole("button", { name: NURSE_BERLIN.title, exact: true })).toBeVisible();
  });
});

test.describe("account page", () => {
  test("a new Free account is offered Pro and has nothing to cancel", async ({ page, user }) => {
    expect(user.plan).toBe("free");
    await openAccount(page, "free");

    await expect(panelTitles(page)).toHaveText(["Your plan: Free", "Usage"]);
    const plan = planSummary(page);
    await expect(plan.getByText("Current plan", { exact: true })).toBeVisible();
    await expect(plan.getByText("No real payment. Your plan switches right away.")).toBeVisible();
    await expect(plan.getByRole("button", { name: UPGRADE })).toBeVisible();
    await expect(planPanel(page).getByText(/trial/i)).toHaveCount(0);
    await expect(plan.getByRole("link", { name: "Compare plans" })).toHaveAttribute(
      "href",
      "/pricing",
    );
    await expect(portalButtons(page)).toHaveCount(0);
  });

  test("the plan dialog: picking 3 months, and Pro starts at once", async ({ page, user }) => {
    expect(user.plan).toBe("free");
    const checkouts = watchCheckouts(page);
    await openAccount(page, "free");
    await planSummary(page).getByRole("button", { name: UPGRADE }).click();

    const choose = page.getByRole("dialog", { name: UPGRADE });
    await expect(
      choose.getByText("Cancel anytime from your account.", { exact: true }),
    ).toBeVisible();
    await expect(choose.getByText("No real payment. Your plan switches right away.")).toBeVisible();
    const pro = choose.getByRole("radio", { name: /^Pro / });
    await expect(pro).toHaveAccessibleName(new RegExp(`\\${price("month")} per month$`));

    await pick(choose, /^3 months$/);
    await expect(pro).toHaveAccessibleName(new RegExp(`\\${price("3month")}\\b`));
    expect(checkouts).toEqual([]);
    await choose.getByRole("button", { name: UPGRADE }).click();

    await expect(yourPlan(page, "pro")).toBeVisible();
    await expect(planSummary(page).getByText("/3 months", { exact: true })).toBeVisible();
    expect(checkouts).toHaveLength(1);
    expect(checkouts[0]).toMatchObject({ plan: "pro", interval: "3month" });
  });

  test("an upgrade link opened in a new tab takes a Free account straight to a 3-month plan", async ({
    page,
    user,
  }) => {
    expect(user.plan).toBe("free");
    const checkouts = watchCheckouts(page);

    await landsOn(page, landing("pro"), async () => {
      await page.goto(upgradeLink("pro", "3month"), { waitUntil: "commit" });
    });

    expect(checkouts).toEqual([{ plan: "pro", interval: "3month" }]);
    await expect(page.getByText(switchedTo("pro"))).toBeVisible();
    await expect(yourPlan(page, "pro")).toBeVisible();
    const plan = planSummary(page);
    await expect(plan.getByText("Active", { exact: true })).toBeVisible();
    await expect(plan.getByText("/3 months", { exact: true })).toBeVisible();
    await expect(panelTitles(page)).toHaveText([
      "Your plan: Pro",
      "Usage",
      "Payment method",
      "Billing history",
    ]);
    await expect(planPanel(page).getByText(LONGER)).toHaveCount(0);
  });

  for (const [interval, per, offersLonger] of [
    ["month", "/month", true],
    ["3month", "/3 months", false],
  ] as const) {
    test(`on Pro for ${PERIODS[interval]}: cancel and card, nothing to upgrade`, async ({
      page,
    }) => {
      await signedInOnPro(page, interval);
      await openAccount(page, "pro");

      const plan = planSummary(page);
      await expect(plan.getByText("Active", { exact: true })).toBeVisible();
      await expect(plan.getByText(per, { exact: true })).toBeVisible();
      await expect(plan.getByText(/trial/i)).toHaveCount(0);
      await expect(panelTitles(page)).toHaveText([
        "Your plan: Pro",
        "Usage",
        "Payment method",
        "Billing history",
      ]);
      await expect(planPanel(page).getByText(LONGER)).toHaveCount(offersLonger ? 1 : 0);
      await expect(plan.getByRole("button", { name: "Cancel plan" })).toBeVisible();
      await expect(planPanel(page).getByRole("button", { name: "Update card" })).toBeVisible();
      await expect(plan.getByText(TEST_MODE_PAID)).toBeVisible();
      await expect(
        planPanel(page).getByRole("button", { name: /^(Upgrade|Change plan|Try )/ }),
      ).toHaveCount(0);
    });
  }

  test("cancelling in test mode moves the account back to Free, with Pro on offer again", async ({
    page,
  }) => {
    await signedInOnPro(page, "month");
    await openAccount(page, "pro");

    await landsOn(page, "/account?portal=mock", () =>
      planSummary(page).getByRole("button", { name: "Cancel plan" }).click(),
    );

    await expect(toasts(page).getByText("Test mode: you're back on Free.")).toBeVisible();
    await expect(yourPlan(page, "free")).toBeVisible();
    await expect(panelTitles(page)).toHaveText(["Your plan: Free", "Usage"]);
    await expect(portalButtons(page)).toHaveCount(0);
    await expect(planSummary(page).getByRole("button", { name: UPGRADE })).toBeVisible();
  });
});
