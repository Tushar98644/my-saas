import type { Locator, Page, Response } from "@playwright/test";
import type { MeResponse, ResumesResponse } from "@/lib/api/types";
import { expect, test } from "./fixtures";
import { sampleResume, seedResume, signInWithForm, subscribe, uniqueEmail } from "./helpers";

// next dev compiles a page or API route on its first visit, which can outlast the expect timeout.
const COMPILE = { timeout: 60_000 };
const STUDIO_KEY = "otto-studio-v1";

type AccountTab = "Plan & billing" | "Preferences" | "Profile";

test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: "ignoreErrors" });
});

function accountTab(page: Page, name: AccountTab): Locator {
  return page.getByRole("tablist", { name: "Account" }).getByRole("tab", { name, exact: true });
}

function tabPanel(page: Page, name: AccountTab): Locator {
  return page.getByRole("tabpanel", { name, exact: true });
}

async function openAccount(page: Page, path = "/dashboard/account") {
  await page.goto(path);
  await expect(page.getByRole("tablist", { name: "Account" })).toBeVisible(COMPILE);
}

async function openTab(page: Page, name: AccountTab): Promise<Locator> {
  const tab = accountTab(page, name);
  await tab.click();
  await expect(tab).toHaveAttribute("aria-selected", "true");
  return tabPanel(page, name);
}

function region(page: Page, name: string | RegExp): Locator {
  return page.getByRole("region", { name, exact: typeof name === "string" });
}

async function getJson<T>(page: Page, url: string): Promise<T> {
  const response = await page.request.get(url);
  expect(response.ok(), `GET ${url}: ${response.status()}`).toBe(true);
  return (await response.json()) as T;
}

function signedInUser(page: Page) {
  return getJson<MeResponse>(page, "/api/me").then((me) => me.user);
}

function isCall(response: Response, method: string, pathname: string): boolean {
  return response.request().method() === method && new URL(response.url()).pathname === pathname;
}

// Fills the email step wherever the sign-in form is, and types the code that dev mode shows.
async function signInHere(page: Page, email: string) {
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByRole("button", { name: "Email me a code" }).click();
  const code = await page
    .getByText(/Dev mode: your code is/)
    .locator("strong")
    .textContent();
  expect(code).toMatch(/^\d{6}$/);
  await page.getByLabel("6-digit code").fill(code ?? "");
}

function stamp(): string {
  return Math.random().toString(36).slice(2, 8);
}

test.describe("account tabs", () => {
  test("each tab shows only its own settings, and the open tab stays in the address through a reload", async ({
    page,
    user,
  }) => {
    await openAccount(page);
    await expect(accountTab(page, "Plan & billing")).toHaveAttribute("aria-selected", "true");
    await expect(region(page, "Your plan: Free")).toBeVisible();
    await expect(region(page, "Job search")).toHaveCount(0);
    await expect(region(page, "Email and sign-in")).toHaveCount(0);

    const preferences = await openTab(page, "Preferences");
    await expect(page).toHaveURL(/\/dashboard\/account\?tab=preferences$/);
    for (const name of ["Job search"]) {
      await expect(preferences.getByRole("heading", { level: 2, name, exact: true })).toBeVisible();
    }
    await expect(region(page, /^Your plan: /)).toHaveCount(0);

    await page.reload();
    await expect(accountTab(page, "Preferences")).toHaveAttribute("aria-selected", "true", COMPILE);
    await expect(
      tabPanel(page, "Preferences").getByRole("heading", { level: 2, name: "Job search" }),
    ).toBeVisible();

    const profile = await openTab(page, "Profile");
    await expect(page).toHaveURL(/\/dashboard\/account\?tab=profile$/);
    await expect(profile.getByRole("region", { name: "Email and sign-in" })).toContainText(
      user.email,
    );
    for (const name of ["Your data", "Delete account"]) {
      await expect(profile.getByRole("region", { name, exact: true })).toBeVisible();
    }
    await expect(region(page, "Job search")).toHaveCount(0);

    await openTab(page, "Plan & billing");
    await expect(page).toHaveURL(/\/dashboard\/account$/);
    await expect(region(page, "Your plan: Free")).toBeVisible();
  });

  test("the arrow, Home and End keys move between the tabs", async ({ page, user }) => {
    await openAccount(page, "/account");
    expect(user.plan).toBe("free");
    const plan = accountTab(page, "Plan & billing");
    await plan.focus();

    await page.keyboard.press("ArrowRight");
    await expect(accountTab(page, "Preferences")).toBeFocused();
    await expect(accountTab(page, "Preferences")).toHaveAttribute("aria-selected", "true");
    await expect(region(page, "Job search")).toBeVisible();

    await page.keyboard.press("End");
    await expect(accountTab(page, "Profile")).toBeFocused();
    await expect(accountTab(page, "Profile")).toHaveAttribute("aria-selected", "true");

    await page.keyboard.press("ArrowRight");
    await expect(plan).toBeFocused();
    await expect(plan).toHaveAttribute("aria-selected", "true");

    await page.keyboard.press("ArrowLeft");
    await expect(accountTab(page, "Profile")).toHaveAttribute("aria-selected", "true");
    await page.keyboard.press("Home");
    await expect(plan).toHaveAttribute("aria-selected", "true");
    await expect(region(page, "Your plan: Free")).toBeVisible();
  });

  // The page used to be one long list with an on-this-page nav; its anchors are still in emails, hints and bookmarks.
  const SECTION_LINKS: ReadonlyArray<{ path: string; tab: AccountTab; section: string | RegExp }> =
    [
      { path: "/dashboard/account#your-data", tab: "Profile", section: "Your data" },
      { path: "/dashboard/account#delete-account", tab: "Profile", section: "Delete account" },
      { path: "/account?tab=profile#plan", tab: "Plan & billing", section: /^Your plan: / },
    ];

  for (const link of SECTION_LINKS) {
    test(`${link.path} opens ${link.tab} on that section`, async ({ page, user }) => {
      expect(user.plan).toBe("free");
      await openAccount(page, link.path);
      await expect(accountTab(page, link.tab)).toHaveAttribute("aria-selected", "true");
      const section = tabPanel(page, link.tab).getByRole("region", {
        name: link.section,
        exact: typeof link.section === "string",
      });
      await expect(section).toBeFocused();
      await expect(section).toBeInViewport();
    });
  }

  test("the account menu opens Plan & billing from any page of the app", async ({ page, user }) => {
    await page.goto("/dashboard/resumes");
    const trigger = page.getByRole("button", { name: `Account, ${user.email}` });
    const item = page.getByRole("menuitem", { name: "Account and billing" });
    // The menu only opens once the page has hydrated, so an early click can do nothing.
    await expect(async () => {
      if (!(await item.isVisible())) await trigger.click();
      await expect(item).toBeVisible({ timeout: 1_000 });
    }).toPass();
    await item.click();
    await expect(page).toHaveURL((url) => url.pathname === "/dashboard/account", COMPILE);
    await expect(accountTab(page, "Plan & billing")).toHaveAttribute("aria-selected", "true");
    await expect(region(page, "Your plan: Free")).toBeVisible();
  });

  test("signed out, a section link signs in on the page and then opens that section", async ({
    page,
  }) => {
    const email = uniqueEmail("account-link");
    await page.goto("/account#your-data");
    await expect(page.getByRole("heading", { level: 1, name: "Sign in" })).toBeVisible(COMPILE);
    await expect(page.getByRole("tablist", { name: "Account" })).toHaveCount(0);

    await signInHere(page, email);
    await expect(accountTab(page, "Profile")).toHaveAttribute("aria-selected", "true", COMPILE);
    const data = region(page, "Your data");
    await expect(data).toBeFocused();
    await expect(data).toBeInViewport();
    await expect(region(page, "Email and sign-in")).toContainText(email);
  });

  test("signed out, an old email's settings link still lands on Preferences after sign-in", async ({
    page,
  }) => {
    const email = uniqueEmail("email-link");
    await page.goto("/dashboard/account#reminders");
    await expect(page).toHaveURL((url) => url.pathname === "/login", COMPILE);

    await signInHere(page, email);
    await expect(page).toHaveURL((url) => url.pathname === "/dashboard/account", COMPILE);
    await expect(accountTab(page, "Preferences")).toHaveAttribute("aria-selected", "true");
  });
});

function dangerZone(page: Page): Locator {
  return region(page, "Delete account");
}

function deleteDialog(page: Page): Locator {
  return page.getByRole("dialog", { name: "Delete your account?" });
}

async function openDeleteDialog(page: Page): Promise<Locator> {
  await dangerZone(page).getByRole("button", { name: "Delete account" }).click();
  const dialog = deleteDialog(page);
  await expect(dialog).toBeVisible();
  return dialog;
}

async function confirmDelete(page: Page, dialog: Locator) {
  await dialog.getByLabel("Type DELETE to confirm").fill("DELETE");
  const deleted = page.waitForResponse((response) => isCall(response, "DELETE", "/api/account"));
  await dialog.getByRole("button", { name: "Delete account" }).click();
  expect((await deleted).ok()).toBe(true);
  await expect(page).toHaveURL((url) => url.pathname === "/", COMPILE);
}

test.describe("deleting an account", () => {
  test("Delete stays off until DELETE is typed, and Cancel keeps the account", async ({
    page,
    user,
  }) => {
    await openAccount(page, "/dashboard/account?tab=profile");
    await expect(dangerZone(page)).toContainText("You can't undo it.");
    await expect(dangerZone(page)).not.toContainText("This also cancels your plan.");

    let dialog = await openDeleteDialog(page);
    await expect(
      dialog.getByText(
        "This deletes your account, the resumes backed up to it, and your usage history. You can't undo it.",
      ),
    ).toBeVisible();
    await expect(dialog.getByText("This also cancels your plan")).toHaveCount(0);
    const confirm = dialog.getByRole("button", { name: "Delete account" });
    const field = dialog.getByLabel("Type DELETE to confirm");
    await expect(field).toBeFocused();
    await expect(confirm).toBeDisabled();
    await field.fill("DELET");
    await expect(confirm).toBeDisabled();
    await field.fill("remove");
    await expect(confirm).toBeDisabled();
    await field.fill(" delete ");
    await expect(confirm).toBeEnabled();

    await dialog.getByRole("button", { name: "Cancel" }).click();
    await expect(dialog).toBeHidden();
    expect((await signedInUser(page))?.id).toBe(user.id);

    dialog = await openDeleteDialog(page);
    await expect(dialog.getByLabel("Type DELETE to confirm")).toHaveValue("");
    await expect(dialog.getByRole("button", { name: "Delete account" })).toBeDisabled();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();

    await page.reload();
    await expect(region(page, "Email and sign-in")).toContainText(user.email, COMPILE);
  });

  test("deleting signs you out for good, and the same email then signs in to a new, empty account", async ({
    page,
    context,
    user,
  }) => {
    const title = `Delete check ${stamp()}`;
    await seedResume(page, { ...sampleResume(), title, source: "import" });

    // The account's resume is on the dashboard and kept in this browser too.
    await page.goto("/dashboard/resumes");
    await expect(page.getByRole("region", { name: "Your resumes" })).toContainText(title, COMPILE);
    await expect
      .poll(() => page.evaluate((key) => localStorage.getItem(key) ?? "", STUDIO_KEY))
      .toContain(title);

    const oldCookies = await context.cookies();
    await openAccount(page, "/dashboard/account?tab=profile");
    await confirmDelete(page, await openDeleteDialog(page));

    await expect(page.getByRole("banner").getByRole("link", { name: "Sign in" })).toBeVisible(
      COMPILE,
    );
    expect(await signedInUser(page)).toBeNull();
    expect(await page.evaluate((key) => localStorage.getItem(key) ?? "", STUDIO_KEY)).not.toContain(
      title,
    );
    // The page was replaced, so Back goes to the page before it, which now asks to sign in.
    await page.goBack();
    await expect(page).toHaveURL((url) => url.pathname === "/login", COMPILE);

    // The old session cookie is dead on the server, not just cleared from the browser.
    await context.addCookies(oldCookies);
    expect(await signedInUser(page)).toBeNull();
    expect((await page.request.get("/api/resumes")).status()).toBe(401);
    await context.clearCookies();

    const listed = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === "/api/resumes" &&
        response.request().method() !== "PUT",
      COMPILE,
    );
    await signInWithForm(page, user.email);
    expect((await listed).ok()).toBe(true);
    const again = await signedInUser(page);
    expect(again?.email).toBe(user.email);
    expect(again?.id).not.toBe(user.id);
    expect(again?.plan).toBe("free");
    expect((await getJson<ResumesResponse>(page, "/api/resumes")).resumes).toEqual([]);

    await page.goto("/dashboard/resumes");
    await expect(page.getByLabel("Upload your resume, a PDF or Word file")).toBeAttached(COMPILE);
    await expect(page.getByText(title)).toHaveCount(0);
    expect(await page.evaluate((key) => localStorage.getItem(key) ?? "", STUDIO_KEY)).not.toContain(
      title,
    );
  });

  test("a Pro account is told deleting also ends the plan, and the same email comes back on Free", async ({
    page,
    user,
  }) => {
    await subscribe(page, "pro", "month");
    expect((await signedInUser(page))?.plan).toBe("pro");

    await openAccount(page, "/account?tab=profile");
    await expect(dangerZone(page)).toContainText("This also cancels your plan.");
    const dialog = await openDeleteDialog(page);
    await expect(dialog.getByText("This also cancels your plan", { exact: true })).toBeVisible();
    await expect(
      dialog.getByText("Your paid plan ends right away, and you won't be charged again."),
    ).toBeVisible();
    await confirmDelete(page, dialog);
    expect(await signedInUser(page)).toBeNull();

    await signInWithForm(page, user.email);
    const again = await signedInUser(page);
    expect(again?.id).not.toBe(user.id);
    expect(again?.plan).toBe("free");
    await openAccount(page, "/account");
    await expect(region(page, "Your plan: Free")).toBeVisible(COMPILE);
  });
});
