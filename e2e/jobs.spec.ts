import type { Locator, Page } from "@playwright/test";
import type { Application, ApplicationResponse } from "@/lib/api/types";
import { expect, test } from "./fixtures";
import { FEED_JOBS, fakeJobFeed } from "./fixtures/jobs-feed";
import { sampleResume, seedResume, signIn, subscribe } from "./helpers";

const DAY_MS = 24 * 60 * 60 * 1000;
// A page's first visit compiles it and the routes it calls, which can take a while on a cold build.
const FIRST_LOAD = { timeout: 45_000 };

const sameYear = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric" });
const otherYear = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
});

// Dates as the tracker writes them: "Nov 28", with the year only when it isn't the current one.
function day(at: number, now = Date.now()): string {
  const format = new Date(at).getFullYear() === new Date(now).getFullYear() ? sameYear : otherYear;
  return format.format(at);
}

function dateInput(at: number): string {
  const date = new Date(at);
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

const leafMonth = new Intl.DateTimeFormat("en-US", { month: "short" });
const spokenDay = new Intl.DateTimeFormat("en-US", {
  month: "long",
  day: "numeric",
  year: "numeric",
});

function escaped(text: string): string {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// A new account that has already passed the first-run "What are you looking for?" step.
async function signedIn(page: Page): Promise<void> {
  await signIn(page);
  const response = await page.request.put("/api/setup", { data: { step: "skipped" } });
  expect(response.ok(), await response.text()).toBe(true);
}

async function withResume(page: Page): Promise<string> {
  const title = `Marketing resume ${Math.random().toString(36).slice(2, 7)}`;
  // An upload: Home and the tracker leave a sample resume out.
  await seedResume(page, { ...sampleResume(), title, source: "import" });
  return title;
}

async function logApplication(page: Page, company: string, role: string): Promise<Application> {
  const response = await page.request.post("/api/applications", {
    data: { company, role, appliedAt: Date.now(), status: "applied" },
  });
  expect(response.status(), await response.text()).toBe(201);
  return ((await response.json()) as ApplicationResponse).application;
}

function jobCard(page: Page, title: string): Locator {
  return page.getByRole("article", { name: title, exact: true });
}

function toasts(page: Page): Locator {
  return page.getByRole("region", { name: "Notifications" });
}

function column(page: Page, name: string): Locator {
  return page.getByRole("region", { name, exact: true });
}

function listRow(page: Page, company: string): Locator {
  return page
    .getByRole("listitem")
    .filter({ has: page.getByRole("heading", { name: company, exact: true }) });
}

async function showList(page: Page): Promise<void> {
  const view = page.getByRole("group", { name: "View" });
  await view.getByRole("button", { name: "List" }).click();
  await expect(view.getByRole("button", { name: "List" })).toHaveAttribute("aria-pressed", "true");
}

// The button flips at once; the save itself is waited for, so leaving the page can't cut it off.
async function saveJob(page: Page, title: string, options?: { timeout: number }): Promise<void> {
  const saved = page.waitForResponse(
    (response) =>
      response.request().method() === "PUT" && response.url().includes("/api/jobs/saved/"),
  );
  await page.getByRole("button", { name: `Save: ${title}`, exact: true }).click(options);
  expect((await saved).ok()).toBe(true);
}

// Runs the action and waits for the tracker write it starts, so a reload right after can't cut the write off.
async function andSaved(page: Page, act: () => Promise<unknown>): Promise<void> {
  const answered = page.waitForResponse(
    (response) =>
      ["POST", "PATCH"].includes(response.request().method()) &&
      new URL(response.url()).pathname.startsWith("/api/applications"),
  );
  await act();
  const response = await answered;
  expect(response.ok(), `${response.request().method()} ${response.url()}`).toBe(true);
}

// Otto's line on Jobs sets its first sentence apart, so in the page text the two sentences meet with no space.
function ottoLine(page: Page, lead: string, rest: string): Locator {
  return page.getByText(new RegExp(`^${escaped(lead)}\\s*${escaped(rest)}$`));
}

// Chrome puts a space before the link's visually hidden ": open this application".
const APPLIED_LINK = /^Applied ?: open this application$/;
// A background refresh can still be inside the fake feed's handler when a test ends.
test.afterEach(async ({ page }) => {
  await page.unrouteAll({ behavior: "ignoreErrors" });
});

test.describe("Jobs tab", () => {
  test("with no resume yet, Jobs asks for one first", async ({ page }) => {
    await signedIn(page);
    await page.goto("/dashboard/jobs");
    await expect(page.getByRole("heading", { level: 1, name: "My jobs" })).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "Jobs that fit your resume will show up here" }),
    ).toBeVisible(FIRST_LOAD);
    await expect(page.getByText("Add a resume and I'll find open jobs that fit it.")).toBeVisible();
    await expect(page.getByRole("article")).toHaveCount(0);
  });

  test("with a resume no open job fits, Jobs says so", async ({ page }) => {
    await signedIn(page);
    await withResume(page);
    await page.goto("/dashboard/jobs");
    // The sample jobs are nurses, engineers and drivers; the resume is in marketing.
    await expect(
      page.getByText("No open jobs match this resume yet. I check the boards every day."),
    ).toBeVisible(FIRST_LOAD);
    await expect(page.getByRole("article")).toHaveCount(0);
  });

  test("Free goes through its closest five matches and keeps the ones it likes", async ({
    page,
  }) => {
    await signedIn(page);
    await withResume(page);
    await fakeJobFeed(page);
    await page.goto("/dashboard/jobs");

    await expect(ottoLine(page, "I found 7 matching jobs.", "Here are the closest 5.")).toBeVisible(
      FIRST_LOAD,
    );
    await expect(page.getByRole("heading", { level: 2, name: "Job 1 of 5" })).toBeVisible();
    // One card at a time; the next one waits under it, out of reach.
    await expect(page.getByRole("article")).toHaveCount(1);

    const top = FEED_JOBS[0]!;
    const card = jobCard(page, top.title);
    await expect(card.getByText(top.company, { exact: true }).first()).toBeVisible();
    await expect(card.getByText("Strong match", { exact: true })).toBeVisible();
    await expect(card.getByText("You have", { exact: true })).toBeVisible();
    for (const skill of top.match.found) {
      await expect(card.getByText(skill, { exact: true })).toBeVisible();
    }
    await expect(page.getByRole("heading", { name: "Your top 5 of 7 matches" })).toBeVisible();
    await expect(page.getByText(/^Pro shows every match from 1,000\+ open jobs/)).toBeVisible();

    await card.getByRole("button", { name: `I like it: ${top.title}`, exact: true }).click();
    await page.getByRole("button", { name: "Keep swiping" }).click();
    await expect(page.getByRole("heading", { name: "Your picks (1)" })).toBeVisible();

    // The arrow keys decide too: left asks why.
    const second = FEED_JOBS[1]!;
    await expect(jobCard(page, second.title)).toBeVisible();
    await page.keyboard.press("ArrowLeft");
    await page.getByRole("button", { name: "Wrong level" }).click();
    await expect(page.getByRole("heading", { level: 2, name: "Job 3 of 5" })).toBeVisible();
  });

  test("the first list says what takes its time, and the next visit has it at once", async ({
    page,
  }) => {
    await signedIn(page);
    await withResume(page);
    await fakeJobFeed(page);
    let hold = Promise.resolve();
    let release = () => {};
    const holdMatches = () => (hold = new Promise<void>((resolve) => (release = resolve)));
    await page.route("**/api/jobs/matches", async (route) => {
      await hold;
      await route.fallback();
    });

    holdMatches();
    await page.goto("/dashboard/jobs");
    await expect(page.getByText("Otto is matching you with the best jobs.")).toBeVisible(
      FIRST_LOAD,
    );
    await expect(page.getByText(/This takes a few seconds\.$/)).toBeVisible();
    release();
    const [first, second] = FEED_JOBS;
    await expect(jobCard(page, first!.title)).toBeVisible();

    // Passed, so the list kept in this browser leaves it out too.
    await page.keyboard.press("ArrowLeft");
    await page.getByRole("button", { name: "Wrong level" }).click();
    await expect(jobCard(page, second!.title)).toBeVisible();

    holdMatches();
    await page.reload();
    await expect(jobCard(page, second!.title)).toBeVisible();
    await expect(page.getByText("Otto is matching you with the best jobs.")).toHaveCount(0);
    // The newer list has the passed job on top again (this feed forgets passes): the one being read stays.
    const newer = page.waitForResponse("**/api/jobs/matches");
    release();
    await (await newer).finished();
    await expect(page.getByRole("heading", { level: 2, name: "Job 1 of 5" })).toBeVisible();
    await expect(jobCard(page, second!.title)).toBeVisible();
  });

  test("Pro saves a job, finds it on the board, and removes it again", async ({ page }) => {
    await signedIn(page);
    await withResume(page);
    await subscribe(page, "pro", "month");
    await fakeJobFeed(page);
    await page.goto("/dashboard/jobs");

    await expect(
      ottoLine(page, "I found 7 jobs that match your resume.", "2 look strong."),
    ).toBeVisible(FIRST_LOAD);
    const job = FEED_JOBS[2]!;
    await page.getByRole("button", { name: `Look at ${job.title} now`, exact: true }).click();
    await saveJob(page, job.title);
    await expect(page.getByRole("heading", { name: "Your picks (1)" })).toBeVisible();

    await page.getByRole("link", { name: "See all saved jobs" }).click();
    const waiting = column(page, "Saved").getByRole("article", { name: job.title });
    await expect(waiting).toBeVisible(FIRST_LOAD);
    await waiting.getByRole("button", { name: `More for ${job.company}` }).click();
    await page.getByRole("menuitem", { name: "Remove from Saved" }).click();
    await expect(waiting).toHaveCount(0);
    await expect(toasts(page)).toContainText("Removed from Saved");
  });

  test("a match is tailored, used and back on top, and each job shows only its own result", async ({
    page,
  }) => {
    await signedIn(page);
    await withResume(page);
    await subscribe(page, "pro", "month");
    await fakeJobFeed(page);
    // Each post names one tool of its own, so a result shown beside the wrong job gives itself away.
    const tools = ["Marketo", "Tableau"];
    await page.route(/\/api\/jobs\/e2e0b000-[0-9a-f-]+$/, (route) => {
      const at = FEED_JOBS.findIndex(({ id }) => route.request().url().endsWith(id));
      const job = FEED_JOBS[at]!;
      const text = `${job.title}\n\nRequirements\n- Strong positioning and messaging skills\n- Sales enablement programs that reps use every week\n- Experience running campaigns in ${tools[at]}\n`;
      return route.fulfill({ json: { ok: true, job, text, posting: null } });
    });
    await page.goto("/dashboard/jobs");
    const [first, second] = [FEED_JOBS[0]!, FEED_JOBS[1]!];
    const bar = page.getByRole("region", { name: "The job you're tailoring for" });
    const results = page.getByRole("region", { name: "Tailoring results" });
    const tailor = (title: string) =>
      jobCard(page, title).getByRole("button", { name: "Tailor my resume" });

    await tailor(first.title).click(FIRST_LOAD);
    await expect(bar).toContainText(first.company, FIRST_LOAD);
    await expect(results.getByRole("button", { name: "Marketo", exact: true })).toBeVisible(
      FIRST_LOAD,
    );
    await results.getByRole("button", { name: "Use this resume" }).click();
    // The last step is for applying: this job on top, its resume ready, and the tools out of the way.
    const apply = page.getByRole("region", { name: "Apply for this job" });
    await expect(apply).toContainText("Your resume is ready");
    await expect(bar).toContainText(first.company);
    await expect(apply.getByRole("link", { name: "Download and apply" })).toBeVisible(FIRST_LOAD);
    await expect(page.getByRole("heading", { name: "Design" })).toHaveCount(0);
    await page.getByRole("button", { name: "Design, Word file and checks" }).click();
    await expect(page.getByRole("heading", { name: "Design" })).toBeVisible();

    // Back on that very job, which now has its resume.
    await page.getByRole("link", { name: "Back to the job" }).click();
    await expect(jobCard(page, first.title)).toContainText(
      "Your resume for this job is ready",
      FIRST_LOAD,
    );

    // The next job starts on its own: nothing of the last one shows beside it.
    await page.getByRole("button", { name: `Look at ${second.title} now`, exact: true }).click();
    await tailor(second.title).click();
    await expect(bar).toContainText(second.company, FIRST_LOAD);
    await expect(results.getByRole("button", { name: "Tableau", exact: true })).toBeVisible(
      FIRST_LOAD,
    );
    await expect(bar).not.toContainText(first.company);
    await expect(results.getByRole("button", { name: "Marketo", exact: true })).toHaveCount(0);
  });

  test("a saved job waits under Saved until it moves to Applied", async ({ page }) => {
    await signedIn(page);
    await withResume(page);
    await subscribe(page, "pro", "month");
    await fakeJobFeed(page);
    const job = FEED_JOBS[1]!;

    await page.goto("/dashboard/jobs");
    await page
      .getByRole("button", { name: `Look at ${job.title} now`, exact: true })
      .click(FIRST_LOAD);
    await saveJob(page, job.title);

    // By the nav: a full load answers saved jobs from the page itself, past fakeJobFeed's stand-in.
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "My jobs", exact: true })
      .click();
    const toApply = column(page, "Saved");
    const waiting = toApply.getByRole("article", { name: job.title });
    await expect(waiting).toBeVisible(FIRST_LOAD);
    await expect(waiting.getByText(job.company)).toBeVisible();

    await andSaved(page, () => waiting.getByRole("button", { name: "I applied" }).click());
    await expect(toasts(page)).toContainText(`Marked as applied at ${job.company}`);
    const applied = column(page, "Applied");
    await expect(applied.getByRole("article", { name: job.title })).toBeVisible();
    await expect(toApply.getByRole("article")).toHaveCount(0);

    await page.reload();
    await expect(applied.getByRole("article", { name: job.title })).toBeVisible(FIRST_LOAD);
    await expect(toApply.getByRole("article")).toHaveCount(0);
  });

  test("on Free the apply link is on Pro, and marking picks applied logs each of them", async ({
    page,
  }) => {
    await signedIn(page);
    await withResume(page);
    const board = await (await page.request.get("/api/board?q=nurse")).text();
    const ids = [...board.matchAll(/"id":"([0-9a-f-]{36})","title"/g)].map((match) => match[1]!);
    expect(ids.length).toBeGreaterThanOrEqual(2);
    await fakeJobFeed(page, ids.slice(0, 2));
    const [first, second] = [FEED_JOBS[0]!, FEED_JOBS[1]!];

    await page.goto("/dashboard/jobs");
    const pick = (title: string) => page.getByRole("listitem").filter({ hasText: title });
    const keep = (title: string) =>
      page.getByRole("button", { name: `I like it: ${title}`, exact: true });
    await keep(first.title).click(FIRST_LOAD);
    await page.getByRole("button", { name: "Keep swiping" }).click();
    await keep(second.title).click();
    const card = pick(first.title);
    const choose = async (title: string, item: string | RegExp) => {
      await page.getByRole("button", { name: `More for ${title}`, exact: true }).click();
      await page.getByRole("menuitem", { name: item }).click();
    };
    await choose(first.title, "Mark applied");
    const followUp = day(Date.now() + 7 * DAY_MS);
    await expect(toasts(page)).toContainText(`Marked as applied at ${first.company}`);
    await expect(toasts(page)).toContainText(`I'll remind you to follow up on ${followUp}.`);
    await expect(card.getByRole("link", { name: APPLIED_LINK })).toBeVisible();

    await choose(second.title, /^Apply/);
    const upgrade = page.getByRole("dialog").filter({ hasText: "come with Pro" });
    await expect(upgrade).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(upgrade).toBeHidden();

    await choose(second.title, "Mark applied");
    await expect(toasts(page)).toContainText(`Marked as applied at ${second.company}`);
    await expect(pick(second.title).getByRole("link", { name: APPLIED_LINK })).toBeVisible();

    await card.getByRole("link", { name: APPLIED_LINK }).click();
    await expect(page.getByRole("heading", { level: 1, name: first.company })).toBeVisible(
      FIRST_LOAD,
    );
    // The page left stays in the document, hidden.
    const shown = page.getByText(first.title, { exact: true }).filter({ visible: true });
    await expect(shown.first()).toBeVisible();
    await expect(
      page
        .getByText(/^Applied /)
        .filter({ visible: true })
        .first(),
    ).toBeVisible();
  });
});

test.describe("Application tracking", () => {
  test("adding an application by hand puts it on the board and in the list", async ({ page }) => {
    await signedIn(page);
    const resume = await withResume(page);
    // The dialog opens "More options" only if the resumes have arrived, so they're shown first.
    await page.goto("/dashboard");
    await expect(page.getByRole("heading", { name: resume, exact: true })).toBeVisible(FIRST_LOAD);
    await page
      .getByRole("navigation", { name: "Main" })
      .getByRole("link", { name: "My jobs", exact: true })
      .click();

    await expect(
      page.getByRole("heading", { name: "Your applications will live here" }),
    ).toBeVisible(FIRST_LOAD);
    await page.getByRole("button", { name: "Add one yourself" }).click();
    const dialog = page.getByRole("dialog", { name: "Add an application" });
    await expect(dialog).toBeVisible();

    await dialog.getByRole("button", { name: "Add application" }).click();
    await expect(dialog.getByText("Add the company you applied to.")).toBeVisible();
    await expect(dialog.getByLabel("Company")).toBeFocused();

    await dialog.getByLabel("Company").fill("Acme Robotics");
    await dialog.getByLabel("Job title").fill("Product Marketing Manager");
    await dialog.getByLabel("Job link").fill("https://jobs.example.com/acme-robotics/42");
    await dialog.getByLabel("Resume you sent").selectOption({ label: resume });
    await expect(dialog.getByLabel("Status")).toHaveValue("applied");
    await andSaved(page, () => dialog.getByRole("button", { name: "Add application" }).click());
    await expect(dialog).toBeHidden();
    await expect(toasts(page)).toContainText("Application added");

    await expect(
      column(page, "Applied").getByRole("article", { name: "Product Marketing Manager" }),
    ).toBeVisible();
    await expect(page.getByText(/^1 application, 0 interviews so far\./)).toBeVisible();

    await showList(page);
    const row = listRow(page, "Acme Robotics");
    await expect(row.getByText("Product Marketing Manager")).toBeVisible();
    await expect(row.getByText(`Applied ${day(Date.now())}, sent “${resume}”`)).toBeVisible();
    await expect(row.getByText(`Follow-up reminder ${day(Date.now() + 7 * DAY_MS)}`)).toBeVisible();
    await expect(
      row.getByRole("link", { name: "Job post for Acme Robotics (opens in a new tab)" }),
    ).toHaveAttribute("href", "https://jobs.example.com/acme-robotics/42");

    await page.reload();
    await expect(listRow(page, "Acme Robotics")).toBeVisible(FIRST_LOAD);
  });

  test("the status menu and next-step button move an application along", async ({ page }) => {
    await signedIn(page);
    await logApplication(page, "Kestrel Health", "Growth Marketing Lead");
    await page.goto("/dashboard/applications");
    await showList(page);

    const row = listRow(page, "Kestrel Health");
    await expect(row.getByText(/^Follow-up reminder /)).toBeVisible(FIRST_LOAD);
    await row
      .getByRole("button", { name: "Status: Applied. Change the status for Kestrel Health" })
      .click();
    const menu = page.getByRole("menu", { name: "Status for Kestrel Health" });
    await expect(menu.getByRole("menuitemradio", { name: /^Applied/ })).toHaveAttribute(
      "aria-checked",
      "true",
    );
    await andSaved(page, () => menu.getByRole("menuitemradio", { name: /^Interview/ }).click());
    await expect(menu).toBeHidden();

    await expect(row.getByRole("button", { name: /^Status: Interview\./ })).toBeVisible();
    await expect(row.getByText(/^Follow-up reminder /)).toHaveCount(0);
    await expect(page.getByText(/^1 application, 1 interview so far\./)).toBeVisible();

    await andSaved(page, () => row.getByRole("button", { name: "Got an offer" }).click());
    await expect(row.getByRole("button", { name: /^Status: Offer\./ })).toBeVisible();
    await expect(row.getByRole("button", { name: "Got an offer" })).toHaveCount(0);

    await page.reload();
    await expect(
      listRow(page, "Kestrel Health").getByRole("button", { name: /^Status: Offer\./ }),
    ).toBeVisible(FIRST_LOAD);
  });

  test("on the board, a card moves to Interview with its interview day, then closes", async ({
    page,
  }) => {
    await signedIn(page);
    await logApplication(page, "Bluefin Analytics", "Senior Product Marketer");
    await page.goto("/dashboard/applications");

    const card = (name: string) =>
      column(page, name).getByRole("article", {
        name: "Bluefin Analytics Senior Product Marketer",
        exact: true,
      });
    await expect(card("Applied")).toBeVisible(FIRST_LOAD);
    await card("Applied").getByRole("button", { name: "Got an interview" }).click();

    const ask = page.getByRole("dialog", { name: "Move to Interview" });
    await expect(ask).toBeVisible();
    const interview = new Date();
    interview.setDate(interview.getDate() + 5);
    await ask.getByLabel("Interview day").fill(dateInput(interview.getTime()));
    await andSaved(page, () => ask.getByRole("button", { name: "Move", exact: true }).click());
    await expect(ask).toBeHidden();

    const interviewing = card("Interview");
    await expect(interviewing).toBeVisible();
    const leaf = `^${leafMonth.format(interview)}\\s*${interview.getDate()}$`;
    await expect(interviewing.getByText(new RegExp(leaf))).toBeVisible();
    await expect(interviewing.getByText("In 5 days", { exact: true })).toBeVisible();
    // The calendar leaf is hidden from screen readers, which hear the full date instead.
    await expect(
      interviewing.getByText(`, ${spokenDay.format(interview)}`, { exact: true }),
    ).toBeAttached();
    await expect(card("Applied")).toHaveCount(0);

    await card("Interview").getByRole("button", { name: "More for Bluefin Analytics" }).click();
    await page
      .getByRole("menu", { name: "Actions for Bluefin Analytics" })
      .getByRole("menuitem", { name: /^Close…/ })
      .click();
    const ending = page.getByRole("dialog", { name: "How did it end?" });
    await andSaved(page, () => ending.getByRole("button", { name: "Rejected" }).click());
    await expect(ending).toBeHidden();
    await expect(card("Closed")).toBeVisible();
    await expect(card("Closed").getByText("Rejected")).toBeVisible();

    await page.reload();
    await page.getByRole("button", { name: /^Closed/ }).click(FIRST_LOAD);
    await expect(card("Closed")).toBeVisible();
    await expect(card("Interview")).toHaveCount(0);
  });

  test("the follow-up reminder can be removed, undone, and removed for good", async ({ page }) => {
    await signedIn(page);
    const application = await logApplication(page, "Copperleaf", "Lifecycle Marketing Manager");
    expect(application.followUpAt).not.toBeNull();
    const reminder = `Follow-up reminder ${day(application.followUpAt!)}`;
    await page.goto("/dashboard/applications");
    await showList(page);

    const row = listRow(page, "Copperleaf");
    await expect(row.getByText(reminder)).toBeVisible(FIRST_LOAD);
    const remove = row.getByRole("button", {
      name: "Remove the follow-up reminder for Copperleaf",
    });

    await andSaved(page, () => remove.click());
    await expect(toasts(page)).toContainText("Reminder removed");
    await expect(row.getByText(/^Follow-up reminder /)).toHaveCount(0);
    await andSaved(page, () => toasts(page).getByRole("button", { name: "Undo" }).click());
    await expect(row.getByText(reminder)).toBeVisible();

    await andSaved(page, () => remove.click());
    await expect(toasts(page)).toContainText("Reminder removed");
    await expect(row.getByText(/^Follow-up reminder /)).toHaveCount(0);

    await page.reload();
    await expect(row.getByRole("button", { name: /^Status: Applied\./ })).toBeVisible(FIRST_LOAD);
    await expect(row.getByText(/^Follow-up reminder /)).toHaveCount(0);
  });

  test("a follow-up that comes due can be snoozed, then marked done", async ({ page }) => {
    await signedIn(page);
    const application = await logApplication(page, "Halcyon Maps", "Brand Marketing Manager");
    const due = application.followUpAt! + DAY_MS;
    await page.clock.setFixedTime(due);
    await page.goto("/dashboard/applications");

    const card = column(page, "Applied").getByRole("article", {
      name: "Halcyon Maps Brand Marketing Manager",
      exact: true,
    });
    await expect(card.getByText("Time to follow up", { exact: true })).toBeVisible(FIRST_LOAD);

    await showList(page);
    const row = listRow(page, "Halcyon Maps");
    await expect(row.getByText("Follow up now")).toBeVisible();
    await andSaved(page, () => row.getByRole("button", { name: "Snooze 3 days" }).click());
    const until = due + 3 * DAY_MS;
    await expect(toasts(page)).toContainText(`Snoozed until ${day(until, until)}`);
    await expect(row.getByText(`Follow-up reminder ${day(until, due)}`)).toBeVisible();
    await expect(row.getByText("Follow up now")).toHaveCount(0);

    await page.clock.setFixedTime(until + DAY_MS);
    await page.reload();
    await expect(row.getByText("Follow up now")).toBeVisible(FIRST_LOAD);
    await andSaved(page, () => row.getByRole("button", { name: "Done", exact: true }).click());
    await expect(toasts(page)).toContainText("Follow-up marked done");
    await expect(row.getByText("Follow up now")).toHaveCount(0);
    await expect(row.getByText(/^Follow-up reminder /)).toHaveCount(0);
  });
});

test.describe("what Free may track", () => {
  test("Free adds applications of its own", async ({ page }) => {
    await signedIn(page);
    await logApplication(page, "Juniper Robotics", "Content Marketing Manager");
    await logApplication(page, "Copperleaf", "Lifecycle Marketing Manager");
    await page.goto("/dashboard/applications");
    await expect(page.getByText(/^2 applications, 0 interviews so far\./)).toBeVisible(FIRST_LOAD);

    await page
      .getByRole("main")
      .getByRole("button", { name: "Add application", exact: true })
      .first()
      .click();
    const dialog = page.getByRole("dialog", { name: "Add an application" });
    await dialog.getByLabel("Company").fill("Tidewater Systems");
    await andSaved(page, () => dialog.getByRole("button", { name: "Add application" }).click());
    await expect(dialog).toBeHidden();
    await expect(page.getByText(/^3 applications, 0 interviews so far\./)).toBeVisible();
  });
});
