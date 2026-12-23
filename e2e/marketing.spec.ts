import type { Page } from "@playwright/test";
import { BRAND } from "@/config/brand";
import { TRANSITION_CUT_SHORT } from "@/lib/observability/config";
import { expect, stubMap, test } from "./fixtures";

type PublicPage = { name: string; path: string; heading: string | RegExp };

const HOME: PublicPage = { name: "home", path: "/", heading: /^Every open job/ };
const COMPANIES: PublicPage = {
  name: "companies",
  path: "/companies",
  heading: "Companies hiring now",
};
// The company and city come from the sample jobs (fixtures/board-jobs.ts).
const COMPANY: PublicPage = {
  name: "company",
  path: "/company/harbour-clinic",
  heading: "Harbour Clinic",
};
const SALARIES: PublicPage = { name: "salaries", path: "/salaries", heading: "What jobs pay" };
const MAP: PublicPage = { name: "map", path: "/map", heading: "Jobs by city" };
const CITY: PublicPage = { name: "city", path: "/map/berlin", heading: "Jobs in Berlin" };
const PRICING: PublicPage = {
  name: "pricing",
  path: "/pricing",
  heading: "Apply to any of",
};
const EXTENSION: PublicPage = {
  name: "Chrome extension",
  path: "/chrome-extension",
  heading: "Apply on the company's own site. Otto fills in the form.",
};
const SIGN_IN: PublicPage = { name: "sign-in", path: "/login", heading: "Sign in or start free" };
const TERMS: PublicPage = { name: "terms", path: "/terms", heading: "Terms of service" };
const PRIVACY: PublicPage = { name: "privacy", path: "/privacy", heading: "Privacy policy" };
const REFUNDS: PublicPage = { name: "refunds", path: "/refunds", heading: "Refund policy" };
const ACCEPTABLE_USE: PublicPage = {
  name: "acceptable use",
  path: "/acceptable-use",
  heading: "Acceptable use policy",
};
const TEMPLATES: PublicPage = {
  name: "resume templates",
  path: "/resume-templates",
  heading: /^\d+ resume formats, each one column of real text\.$/,
};
const ATS_INDEX: PublicPage = {
  name: "ATS guides",
  path: "/ats",
  heading: "How hiring software reads your resume",
};
const ATS_GUIDE: PublicPage = {
  name: "Workday ATS guide",
  path: "/ats/workday",
  heading: "How Workday reads your resume",
};
const COMPARE_INDEX: PublicPage = {
  name: "comparisons",
  path: "/compare",
  heading: "How Otto Sensei compares",
};
const COMPARISON: PublicPage = {
  name: "Jobscan comparison",
  path: "/compare/jobscan",
  heading: "Otto Sensei vs Jobscan",
};
const JOB_MATCH: PublicPage = {
  name: "job match check",
  path: "/job-match",
  heading: "Does your resume match this job?",
};
const FREE_TOOLS: PublicPage = {
  name: "free tools",
  path: "/free-tools",
  heading: "Free tools for your job search",
};
const RESUME_CHECKER: PublicPage = {
  name: "resume checker",
  path: "/resume-checker",
  heading: "Free resume checker: see how hiring software reads your file",
};
const RESUME_EXAMPLES: PublicPage = {
  name: "resume examples",
  path: "/resume-examples",
  heading: /^Resume examples for \d+ jobs\.$/,
};
const RESUME_BUILDER: PublicPage = {
  name: "resume builder",
  path: "/resume-builder",
  heading: "A resume builder that shows what software reads.",
};
const APPLICATION_TRACKER: PublicPage = {
  name: "application tracker",
  path: "/job-application-tracker",
  heading: "A job application tracker that reminds you to follow up.",
};

const BLOG: PublicPage = {
  name: "blog",
  path: "/blog",
  heading: "Job search guides with something to use today.",
};
const STARTUP_JOBS: PublicPage = {
  name: "startup jobs",
  path: "/startup-jobs",
  heading: "Startup jobs",
};
const STUDENTS: PublicPage = {
  name: "students",
  path: "/students",
  heading: /^Free job search tools for students/,
};
const HIRING_REPORT: PublicPage = {
  name: "startup hiring report",
  path: "/startup-hiring-report",
  heading: /^Startup hiring report, /,
};
const ABOUT: PublicPage = { name: "about", path: "/about", heading: "Who makes Otto Sensei" };

// A part of a page that an in-page link scrolls to, found by its heading.
type PageSection = { path: string; hash: string; level: number; heading: RegExp };

const CONNECTOR_SECTION: PageSection = {
  path: "/free-tools",
  hash: "#mcp",
  level: 2,
  heading: /^Otto Jobs in Claude and ChatGPT$/,
};

// The same links in the job board's bar and in the one on every other public page.
const NAV: readonly (readonly [label: string, to: PublicPage])[] = [
  ["Jobs", HOME],
  ["Companies", COMPANIES],
  ["Salaries", SALARIES],
  ["Map", MAP],
  ["Tools", FREE_TOOLS],
];
const NAV_LINKS = NAV.map(([label]) => label);

const PUBLIC_PAGES: readonly PublicPage[] = [
  HOME,
  COMPANIES,
  COMPANY,
  SALARIES,
  MAP,
  CITY,
  PRICING,
  FREE_TOOLS,
  EXTENSION,
  SIGN_IN,
  TERMS,
  PRIVACY,
  REFUNDS,
  ACCEPTABLE_USE,
  TEMPLATES,
  ATS_INDEX,
  ATS_GUIDE,
  COMPARE_INDEX,
  COMPARISON,
  JOB_MATCH,
];

type FooterLink = { label: string; to: PublicPage | PageSection } | { label: string; href: string };

const FOOTER_LINKS: readonly FooterLink[] = [
  { label: "Jobs", to: HOME },
  { label: "Companies", to: COMPANIES },
  { label: "Salaries", to: SALARIES },
  { label: "Map", to: MAP },
  { label: "Otto for Chrome", to: EXTENSION },
  { label: "Pricing", to: PRICING },
  { label: "Resume checker", to: RESUME_CHECKER },
  { label: "Resume templates", to: TEMPLATES },
  { label: "Resume examples", to: RESUME_EXAMPLES },
  { label: "Job match check", to: JOB_MATCH },
  { label: "Resume builder", to: RESUME_BUILDER },
  { label: "Application tracker", to: APPLICATION_TRACKER },
  { label: "ATS guides", to: ATS_INDEX },
  { label: "Comparisons", to: COMPARE_INDEX },
  { label: "Blog", to: BLOG },
  // Files in R2 (docs/job-files.md, "Job list pages"), so only its address is here.
  { label: "Jobs by role and place", href: "/jobs" },
  { label: "Startup jobs", to: STARTUP_JOBS },
  { label: "Startup hiring report", to: HIRING_REPORT },
  { label: "For students", to: STUDENTS },
  { label: "About", to: ABOUT },
  { label: "Otto Jobs connector", to: CONNECTOR_SECTION },
  { label: "LinkedIn", href: "https://www.linkedin.com/company/ottosensei" },
  { label: "Contact", href: `mailto:${BRAND.supportEmail}` },
  { label: "Privacy", to: PRIVACY },
  { label: "Terms", to: TERMS },
  { label: "Refunds", to: REFUNDS },
  { label: "Acceptable use", to: ACCEPTABLE_USE },
];

// The menus' link to the pricing page.
const OFFER = /^(Pro from|First month for) \$\d+/;

const PHONE = { width: 390, height: 844 };

// Console errors, uncaught errors, failed requests and error responses the page runs into.
// next dev names a script of a dashboard page that it never writes, so the browser asks for it in vain. The built site's
// own names are checked by scripts/checks/view-code.ts.
const DEV_ONLY_SCRIPT = /\/_next\/static\/chunks\/src_features_[^/]+\.js$/;

function watchForProblems(page: Page, { navigates = false } = {}): string[] {
  const problems: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error" && !DEV_ONLY_SCRIPT.test(message.location().url))
      problems.push(`console error: ${message.text()}`);
  });
  page.on("pageerror", (error) => {
    // Leaving a page while it is still blending in is fine.
    if (!TRANSITION_CUT_SHORT.test(error.message))
      problems.push(`uncaught error: ${error.message}`);
  });
  page.on("requestfailed", (request) => {
    const reason = request.failure()?.errorText ?? "unknown";
    // Leaving a page cancels what it was still fetching; nothing went wrong.
    if (navigates && reason === "net::ERR_ABORTED") return;
    problems.push(`failed request: ${request.method()} ${request.url()} (${reason})`);
  });
  page.on("response", (response) => {
    // next dev runs each effect twice, so a page cancels its first read and asks again. A cancelled read is fine
    // only once the same address has answered.
    const cancelled = problems.indexOf(
      `failed request: ${response.request().method()} ${response.url()} (net::ERR_ABORTED)`,
    );
    if (response.ok() && cancelled >= 0) problems.splice(cancelled, 1);
    if (response.status() >= 400 && !DEV_ONLY_SCRIPT.test(response.url())) {
      problems.push(`HTTP ${response.status()}: ${response.request().method()} ${response.url()}`);
    }
  });
  return problems;
}

function pageHeading(page: Page, { heading }: PublicPage) {
  return page.getByRole("heading", { level: 1, name: heading });
}

async function expectOn(page: Page, target: PublicPage) {
  await expect(page).toHaveURL((url) => url.pathname === target.path);
  await expect(pageHeading(page, target)).toBeVisible();
}

function header(page: Page) {
  return page.getByRole("banner");
}

function mainNav(page: Page) {
  return page.getByRole("navigation", { name: "Main" });
}

function footerNav(page: Page) {
  return page.getByRole("contentinfo").getByRole("navigation", { name: "Footer" });
}

async function expectAt(page: Page, { path, hash, level, heading }: PageSection) {
  await expect(page).toHaveURL((url) => url.pathname === path && url.hash === hash);
  // Lenis marks the page while it glides, so the heading is checked where the scroll ends.
  await expect(page.locator("html")).not.toHaveClass(/\blenis-smooth\b/);
  await expect(page.getByRole("heading", { level, name: heading })).toBeInViewport();
}

async function expectArrived(page: Page, target: PublicPage | PageSection) {
  if ("hash" in target) await expectAt(page, target);
  else await expectOn(page, target);
}

// The menu button only toggles once the page has hydrated, so a click that came too early is tried again.
async function openMenu(page: Page) {
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  await expect(async () => {
    if ((await menu.getAttribute("aria-expanded")) !== "true") await menu.click();
    await expect(menu).toHaveAttribute("aria-expanded", "true", { timeout: 1_000 });
  }).toPass();
}

// A screen at a time, so every lazy image on the way starts loading.
async function scrollToEnd(page: Page) {
  await page.evaluate(async () => {
    const nextFrame = () =>
      new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    let last = -1;
    while (window.scrollY !== last) {
      last = window.scrollY;
      window.scrollBy({ top: window.innerHeight, behavior: "instant" });
      await nextFrame();
    }
  });
}

// How far the page reaches past the screen's right edge, and the outermost elements that stick out.
async function sidewaysOverflow(page: Page) {
  await page.evaluate(() => document.fonts.ready);
  return page.evaluate(() => {
    const root = document.documentElement;
    const width = root.clientWidth;
    const clipsX = (element: Element) => {
      const { overflowX } = getComputedStyle(element);
      return overflowX !== "visible";
    };
    const culprits: string[] = [];
    for (const element of document.body.querySelectorAll("*")) {
      if (element.getBoundingClientRect().right <= width + 0.5) continue;
      let parent = element.parentElement;
      let shown = true;
      while (parent && parent !== document.body) {
        if (clipsX(parent) || parent.getBoundingClientRect().right > width + 0.5) {
          shown = false;
          break;
        }
        parent = parent.parentElement;
      }
      if (shown) {
        const label = element.id ? `#${element.id}` : (element.getAttribute("class") ?? "");
        culprits.push(`<${element.tagName.toLowerCase()}> ${label.slice(0, 100)}`);
      }
    }
    return { extra: root.scrollWidth - width, culprits: culprits.slice(0, 5) };
  });
}

test.beforeEach(async ({ page }) => stubMap(page));

test.describe("each public page loads cleanly", () => {
  for (const target of PUBLIC_PAGES) {
    test(`the ${target.name} page loads with no console errors or failed requests`, async ({
      page,
    }) => {
      const problems = watchForProblems(page);
      await page.goto(target.path);
      await expect(pageHeading(page, target)).toBeVisible();
      await expect(header(page).getByRole("link", { name: "Otto Sensei" })).toBeVisible();
      await scrollToEnd(page);
      await expect(page.getByRole("contentinfo")).toBeInViewport();
      await page.waitForLoadState("networkidle");
      expect(problems, `problems on ${target.path}`).toEqual([]);
    });
  }
});

test.describe("navigation", () => {
  test("the main navigation opens each page, from the guides' bar and from the board's", async ({
    page,
  }) => {
    const problems = watchForProblems(page, { navigates: true });
    await page.goto(TERMS.path);
    await expect(pageHeading(page, TERMS)).toBeVisible();
    await expect(mainNav(page).getByRole("link")).toHaveText(NAV_LINKS);

    // The first click leaves a guide page; the rest go from one board page to the next.
    for (const [label, to] of NAV) {
      await mainNav(page).getByRole("link", { name: label, exact: true }).click();
      await expectOn(page, to);
      const here = mainNav(page).getByRole("link", { name: label, exact: true });
      await expect(here).toHaveAttribute("aria-current", "page");
      await expect(mainNav(page).getByRole("link")).toHaveText(NAV_LINKS);
    }

    await header(page).getByRole("link", { name: OFFER }).click();
    await expectOn(page, PRICING);
    await header(page).getByRole("link", { name: "Sign in", exact: true }).click();
    await expectOn(page, SIGN_IN);
    await header(page).getByRole("link", { name: "Otto Sensei" }).click();
    await expectOn(page, HOME);
    expect(problems).toEqual([]);
  });

  test("Add my resume opens the studio from a guide, and sign-in from the board", async ({
    page,
  }) => {
    const problems = watchForProblems(page, { navigates: true });
    await page.goto(PRICING.path);
    await header(page).getByRole("link", { name: "Add my resume" }).click();
    await expect(page).toHaveURL(
      (url) => url.pathname === "/login" && url.searchParams.get("next") === "/dashboard",
    );
    await expect(pageHeading(page, SIGN_IN)).toBeVisible();

    await page.goto(TERMS.path);
    await header(page).getByRole("link", { name: "Add my resume" }).click();
    await expect(page).toHaveURL((url) => url.pathname === "/studio");
    await expect(page.getByLabel("Upload your resume, a PDF or Word file")).toBeAttached({
      timeout: 45_000,
    });
    expect(problems).toEqual([]);
  });

  test("every footer link opens its page", async ({ page }) => {
    // Two dozen pages, some compiled on this first visit.
    test.setTimeout(300_000);
    const problems = watchForProblems(page, { navigates: true });
    await page.goto(TERMS.path);
    await expect(footerNav(page).getByRole("link")).toHaveText(
      FOOTER_LINKS.map(({ label }) => label),
    );
    for (const link of FOOTER_LINKS) {
      const anchor = footerNav(page).getByRole("link", { name: link.label, exact: true });
      if ("href" in link) {
        await expect(anchor).toHaveAttribute("href", link.href);
        continue;
      }
      await anchor.click();
      await expectArrived(page, link.to);
    }
    expect(problems).toEqual([]);
  });

  test("the guide and comparison lists open each page and lead back", async ({ page }) => {
    const problems = watchForProblems(page, { navigates: true });
    await page.goto(ATS_INDEX.path);
    const guides = page.getByRole("region", { name: "Hiring systems" }).getByRole("link");
    await expect(guides.first()).toBeVisible();
    for (const href of await guides.evaluateAll((links) =>
      links.map((link) => link.getAttribute("href") ?? ""),
    )) {
      expect(href).toMatch(/^\/ats\/[a-z]+$/);
      expect((await page.request.get(href)).status(), href).toBe(200);
    }
    await guides.filter({ hasText: /^Workday/ }).click();
    await expectOn(page, ATS_GUIDE);
    await page
      .getByRole("navigation", { name: "Breadcrumb" })
      .getByRole("link", { name: "ATS guides" })
      .click();
    await expectOn(page, ATS_INDEX);

    await page.goto(COMPARE_INDEX.path);
    const comparisons = page
      .getByRole("region", { name: "Otto Sensei vs the others" })
      .getByRole("link");
    await expect(comparisons.first()).toBeVisible();
    for (const href of await comparisons.evaluateAll((links) =>
      links.map((link) => link.getAttribute("href") ?? ""),
    )) {
      expect(href).toMatch(/^\/compare\/[a-z0-9]+(-[a-z0-9]+)*$/);
      expect((await page.request.get(href)).status(), href).toBe(200);
    }
    await comparisons.filter({ hasText: /^Otto Sensei vs Jobscan/ }).click();
    await expectOn(page, COMPARISON);
    await page
      .getByRole("region", { name: "Try it on your resume" })
      .getByRole("link", { name: "Run the free match check" })
      .click();
    await expectOn(page, JOB_MATCH);
    expect(problems).toEqual([]);
  });

  test("signed in, the bar offers the person's own pages instead of Sign in", async ({
    page,
    user,
  }) => {
    expect(user.plan).toBe("free");
    const problems = watchForProblems(page, { navigates: true });
    await page.goto(TEMPLATES.path);
    await expect(pageHeading(page, TEMPLATES)).toBeVisible();
    await expect(header(page).getByRole("link", { name: "Dashboard", exact: true })).toBeVisible();
    await expect(mainNav(page).getByRole("link")).toHaveText(NAV_LINKS);
    await expect(header(page).getByRole("link", { name: "Sign in", exact: true })).toHaveCount(0);
    await expect(header(page).getByRole("link", { name: "Add my resume" })).toHaveCount(0);

    // The logo opens the job board, which signed-in people keep too.
    await header(page).getByRole("link", { name: "Otto Sensei" }).click();
    await expect(
      header(page).getByRole("button", { name: `Account, ${user.email}` }),
    ).toBeVisible();
    await expect(page).toHaveURL((url) => url.pathname === "/");
    await expect(header(page).getByRole("link", { name: "Sign in", exact: true })).toHaveCount(0);
    await expect(mainNav(page).getByRole("link")).toHaveText([
      "Jobs",
      "My jobs",
      "Resumes",
      ...NAV_LINKS.slice(1),
    ]);
    await mainNav(page).getByRole("link", { name: "Resumes", exact: true }).click();
    await expect(page).toHaveURL((url) => url.pathname === "/dashboard/resumes");
    expect(problems).toEqual([]);
  });
});

test.describe("addresses", () => {
  for (const { path, lang, h1 } of [
    { path: "/es", lang: "es", h1: /^Todos los empleos abiertos/ },
    { path: "/pt-br", lang: "pt-BR", h1: /\S/ },
    { path: "/fr", lang: "fr", h1: /\S/ },
    { path: "/de", lang: "de", h1: /\S/ },
  ]) {
    test(`${path} is the job board in that language, and keeps it from page to page`, async ({
      page,
    }) => {
      const problems = watchForProblems(page, { navigates: true });
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      const title = page.getByRole("heading", { level: 1 });
      await expect(title).toHaveText(h1);
      await expect(title).not.toHaveText(HOME.heading);
      await header(page).locator(`a[href="${path}/companies"]`).first().click();
      await expect(page).toHaveURL((url) => url.pathname === `${path}/companies`);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);

      await page.getByRole("contentinfo").getByRole("link", { name: "English" }).click();
      await expectOn(page, COMPANIES);
      await expect(page.locator("html")).toHaveAttribute("lang", "en");
      expect(problems).toEqual([]);
    });
  }

  for (const [from, to] of [
    ["/en", "/"],
    ["/en/pricing", "/pricing"],
    ["/startup-jobs/map", "/map"],
    ["/es/startup-jobs/map", "/es/map"],
    ["/jobs", "/startup-jobs"],
  ] as const) {
    test(`${from} moved to ${to} for good`, async ({ page }) => {
      const answer = await page.request.get(from, { maxRedirects: 0 });
      expect(answer.status()).toBe(308);
      expect(new URL(answer.headers().location ?? "", answer.url()).pathname).toBe(to);
    });
  }

  for (const path of ["/", "/es", "/pricing", "/de/pricing", "/terms"]) {
    test(`a ?code= link to ${path} keeps the code for checkout`, async ({ page, context }) => {
      await page.goto(`${path}?code=save20`);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      const kept = (await context.cookies()).find(({ name }) => name === "otto_promo");
      expect(kept?.value).toBe("SAVE20");
      expect((kept?.expires ?? 0) * 1000).toBeGreaterThan(Date.now() + 13 * 24 * 60 * 60 * 1000);
    });
  }
});

test.describe("resume bullet checker", () => {
  test("checks pasted lines without sending them anywhere", async ({ page }) => {
    // One made-up word that URL encoding leaves alone, so a request carrying the line shows it.
    const marker = "Quillmarsh";
    await page.goto("/resume-bullet-checker");
    const carried: string[] = [];
    page.on("request", (request) => {
      if (`${request.url()} ${request.postData() ?? ""}`.includes(marker)) {
        carried.push(`${request.method()} ${request.url()}`);
      }
    });
    await page
      .getByRole("textbox", { name: "Your resume lines" })
      .fill(`Responsible for the ${marker} blog`);
    await page.getByRole("button", { name: "Check my lines" }).click();
    await expect(page.getByRole("region", { name: "What Otto found" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Let Otto fix it" })).toBeVisible();
    await page.waitForLoadState("networkidle");
    expect(carried).toEqual([]);
  });
});

test.describe("on a 390px phone", () => {
  test.use({ viewport: PHONE });

  for (const target of PUBLIC_PAGES) {
    test(`the ${target.name} page has no sideways scroll @mobile`, async ({ page }) => {
      await page.goto(target.path);
      await expect(pageHeading(page, target)).toBeVisible();
      await expect(page.getByRole("button", { name: "Menu" })).toBeVisible();
      // Measured once the page has hydrated and its images are in.
      await page.waitForLoadState("networkidle");
      const { extra, culprits } = await sidewaysOverflow(page);
      expect(extra, `${target.path} is wider than the screen: ${culprits.join(", ")}`).toBe(0);
      const scrolledX = await page.evaluate(() => {
        window.scrollTo({ left: 400, behavior: "instant" });
        return window.scrollX;
      });
      expect(scrolledX, `${target.path} scrolls sideways`).toBe(0);
    });
  }

  test("the menu on a guide page opens, navigates and closes @mobile", async ({ page }) => {
    const problems = watchForProblems(page, { navigates: true });
    await page.goto(PRIVACY.path);
    await expect(pageHeading(page, PRIVACY)).toBeVisible();
    await expect(mainNav(page)).toBeHidden();

    await openMenu(page);
    await expect(mainNav(page).getByRole("link")).toHaveText([
      ...NAV_LINKS,
      OFFER,
      "Add my resume",
      "Sign in",
    ]);
    await page.keyboard.press("Escape");
    await expect(mainNav(page)).toBeHidden();
    await expect(page.getByRole("button", { name: "Menu" })).toBeFocused();

    await openMenu(page);
    await mainNav(page).getByRole("link", { name: "Sign in", exact: true }).click();
    await expectOn(page, SIGN_IN);
    expect(problems).toEqual([]);
  });

  test("the menu on the job board opens, navigates and closes @mobile", async ({ page }) => {
    const problems = watchForProblems(page, { navigates: true });
    await page.goto(HOME.path);
    await expect(pageHeading(page, HOME)).toBeVisible();
    await expect(mainNav(page)).toBeHidden();

    await openMenu(page);
    const menu = page.getByRole("dialog", { name: "Menu" });
    await expect(menu.getByRole("navigation", { name: "Main" }).getByRole("link")).toHaveText([
      ...NAV_LINKS,
      OFFER,
    ]);
    await expect(menu.getByRole("link", { name: "Sign in" })).toBeVisible();
    await expect(menu.getByRole("link", { name: "Add my resume" })).toBeVisible();
    await menu.getByRole("button", { name: "Close menu" }).click();
    await expect(menu).toBeHidden();

    await openMenu(page);
    await menu.getByRole("link", { name: "Companies", exact: true }).click();
    await expectOn(page, COMPANIES);
    await expect(menu).toBeHidden();
    expect(problems).toEqual([]);
  });
});
