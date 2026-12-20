import { gzipSync } from "node:zlib";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { IntentLink } from "@/components/site/intent-link";
import { ROUTES } from "@/components/site/routes";
import { ENABLED_LOCALES, type Locale } from "@/i18n/config";
import { formatFor } from "@/i18n/intl";
import { loadMessages } from "@/i18n/messages";
import { localizedPath, localizer, PAGE_KEYS } from "@/i18n/pages";
import * as publish from "@/i18n/publish";
import { resetEnvForTests } from "@/lib/env";
import type { CompanyPageData } from "@/lib/job-feed/company-pages";
import { TEST_ASSETS } from "../assets";
import live from "../fixtures/live-company.json";
import { isLeanPath } from "../paths";
import {
  decode,
  DROPPED,
  headTags,
  OLD_FOOTER_WORDS,
  ORIGIN,
  siteLinks,
  visibleText,
  words,
} from "../testing";
import {
  companyAlertsOn,
  companyPageFor,
  companyRoute,
  renderCompany,
  type CompanyReader,
} from "./company";
import { JobCard } from "./startup-parts";

// Every company and amount has its page here (kept.test.ts checks the real list).
vi.mock("@/lib/seo-pages/kept", () => import("@/lib/seo-pages/kept-all"));

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

// PwC's row as the saved live pages (en and de, 2026-12-13) showed it.
const ROW = live.row as CompanyPageData;
const copy = (row: CompanyPageData): CompanyPageData => JSON.parse(JSON.stringify(row));
// With the email box, as production renders it once email and the postal address are set.
const render = (locale: Locale, row: CompanyPageData = ROW, alerts = true) =>
  renderCompany(locale, row, TEST_ASSETS, { alerts });
// Eight related companies, as the daily build stores them (relatedCompanies).
const RELATED = Array.from({ length: 8 }, (_, index) => ({
  slug: `pacific-company-${index}`,
  name: `Pacific Company ${index}`,
  jobs: 10 + index,
}));
const withRelated = (row: CompanyPageData = ROW): CompanyPageData => ({
  ...copy(row),
  related: RELATED,
  month: "2026-12",
  built: "2026-12-16",
});
// The search title and description since 2026-12-15 (CTR: shaped like "<company> careers" and "<company> workday"
// searches); the saved live page has the earlier ones. The fixture's row has no month, so the title has none.
const NEW_HEAD = {
  en: {
    title: "PwC careers: 392 open jobs · Otto Sensei",
    description:
      "392 open jobs at PwC, checked daily on its own careers page. Apply on Workday: where they are and how to get your resume read.",
  },
  de: {
    title: "PwC Karriere: 392 offene Stellen · Otto Sensei",
    description:
      "392 offene Stellen bei PwC, täglich auf der eigenen Karriereseite geprüft. Bewirb dich über Workday: wo sie sind und wie dein Lebenslauf gelesen wird.",
  },
} as const;
const TITLE_TAGS = new Set(["title", "og:title", "twitter:title"]);
const DESCRIPTION_TAGS = new Set(["description", "og:description", "twitter:description"]);
const reader = (row: CompanyPageData | null = ROW) =>
  vi.fn<CompanyReader>(async (slug) => (row && slug === row.slug ? row : null));

describe("a lean company page", () => {
  it("prints the live page's head tags, less the ones the App Router dropped", async () => {
    for (const locale of ["en", "de"] as const) {
      const expected = live[locale].head
        .filter(([name]) => !DROPPED.has(name ?? ""))
        .map(([name, value]) => [
          name,
          TITLE_TAGS.has(name ?? "")
            ? NEW_HEAD[locale].title
            : DESCRIPTION_TAGS.has(name ?? "")
              ? NEW_HEAD[locale].description
              : value,
        ]);
      const html = await render(locale);
      expect(headTags(html).sort(), locale).toEqual(expected.sort());
      expect(html, locale).not.toContain('"ItemList"');
      expect(html, locale).not.toContain("__next_f");
      expect(html, locale).not.toMatch(/<meta name=robots/);
      const types = [...html.matchAll(/<script type=application\/ld\+json>(.*?)<\/script>/g)].map(
        ([, data]) => (JSON.parse(data!) as { "@type": string })["@type"],
      );
      expect(types, locale).toEqual(["BreadcrumbList", "Organization"]);
    }
  });

  it("keeps every visible word of the live page (the menu button's hidden label is its aria-label now)", async () => {
    for (const locale of ["en", "de"] as const) {
      const html = await render(locale);
      const labels = [...html.matchAll(/<button aria-label="?([^">]+)/g)].map(([, label]) => label);
      const lean = words(`${visibleText(html)} ${labels.join(" ")}`);
      // The jobs moved above "how to apply" (2026-12-17), so its line points up now.
      // The link to the employer's own job board is gone (2026-12-19): apply links are Pro's.
      // A job row names its source only where the source's terms ask for it (2026-12-20).
      const moved = new Set(["below", "unten", "opening", "page", "via", "über"]);
      const missing = [...words(live[locale].text)].filter(
        (word) => !lean.has(word) && !moved.has(word) && !OLD_FOOTER_WORDS.has(word),
      );
      expect(missing, locale).toEqual([]);
    }
  });

  it("lists the 20 jobs in the row's order, their apply links behind Pro, with one new-tab note", async () => {
    const html = await render("en");
    // The paywall (src/lib/job-feed/paywall.ts): Workday's posts print the title and the job's id, not the link.
    expect(html).not.toMatch(/<li><a href=\S+ target=_blank rel=noopener aria-describedby/);
    const titles = [...html.matchAll(/<li><span data-j=[^>]+>([^<]*)<\/span>/g)];
    expect(titles.map(([, title]) => decode(title!))).toEqual(
      ROW.detail.jobs.map((job) => job.title),
    );
    expect(
      html.match(/<p id=nt hidden>\(opens the original post in a new tab\)<\/p>/g),
    ).toHaveLength(1);
    expect(html).toContain("<p>Kuala Lumpur</p><p>Posted Dec 9, 2026</p>");
    expect(html).not.toContain("nofollow");
    expect(html).toMatch(/<body class=site-v2 data-r="\/companies\/\[slug\]">/);
    expect(await render("de")).toMatch(/<html lang=de>.*data-r="\/\[lang\]\/companies\/\[slug\]"/s);
  });

  it("puts the jobs first: the title block, then the list, then the numbers and how to apply", async () => {
    for (const locale of ENABLED_LOCALES) {
      const html = await render(locale);
      const at = (needle: string) => html.indexOf(needle);
      expect(at("<h1>"), locale).toBeGreaterThan(0);
      expect(at("<h1>"), locale).toBeLessThan(at("id=jobs-title"));
      expect(at("id=jobs-title"), locale).toBeLessThan(at("class=st"));
      expect(at("class=st"), locale).toBeLessThan(at("id=apply-title"));
      expect(html, locale).not.toContain("class=ha");
    }
  });

  it("gives each job row a match check and a tailor action through the page's data, added by the script", async () => {
    const html = await render("en");
    // The slug for analytics, this language's sign-in and match check, and the labels, read by src/lean/client/a.ts
    // tailorButtons, which adds the link and button to each row.
    expect(html).toContain(
      '<div class=co data-c=pwc data-l=/login data-m=/job-match data-s="See your match" data-t="Tailor my resume">',
    );
    expect(html).not.toContain("<button type=button>");
    for (const locale of ENABLED_LOCALES) {
      const t = await loadMessages(locale, "jobPages");
      const page = decode(await render(locale));
      expect(page, locale).toContain(`data-l=${localizedPath(locale, ROUTES.login)} `);
      expect(page, locale).toContain(`data-s="${t.company.matchJob}"`);
      expect(page, locale).toContain(`data-t="${t.company.tailorJob}"`);
    }
    const empty = copy(ROW);
    empty.jobs = 0;
    empty.detail = { jobs: [], families: [], cities: [] };
    const none = await render("en", empty);
    expect(none).not.toContain("data-t=");
    expect(none).not.toContain("data-m=");
  });

  it("offers 'Email me new <company> jobs' after the first 5 jobs, with no account, in every language", async () => {
    const html = await render("en");
    const rows = (part: string) => part.match(/<li><span data-j=/g)?.length ?? 0;
    const form = html.indexOf("<div class=ca ");
    expect(form).toBeGreaterThan(0);
    expect(rows(html.slice(0, form))).toBe(5);
    expect(rows(html.slice(form))).toBe(ROW.detail.jobs.length - 5);
    expect(html).toContain("<h3 id=alert-title>Email me new PwC jobs</h3>");
    expect(html).toContain(
      "<form novalidate method=post action=/api/company-alerts data-ca=pwc data-g=en ",
    );
    expect(html).toContain("<input type=email name=email id=ae autocomplete=email required");
    // The field only bots fill, hidden from people and screen readers.
    expect(html).toContain(
      "<label class=hp aria-hidden=true>Leave this empty<input name=website tabindex=-1",
    );
    expect(html).toContain("Every email has a one-click unsubscribe. <a href=/privacy>Privacy</a>");
    for (const locale of ENABLED_LOCALES) {
      const t = await loadMessages(locale, "jobPages");
      const page = decode(await render(locale));
      expect(page, locale).toContain(`data-ca=pwc data-g=${locale} `);
      expect(page, locale).toContain(t.company.alert.title.replace("{company}", "PwC"));
      expect(page, locale).toContain(`>${t.company.alert.button}</button>`);
    }
    // A company with no open job still takes sign-ups: it says so, then the form.
    const empty = copy(ROW);
    empty.jobs = 0;
    empty.detail = { jobs: [], families: [], cities: [] };
    const none = await render("en", empty);
    expect(none.indexOf("No open jobs right now.")).toBeLessThan(none.indexOf("<div class=ca "));
  });

  it("leaves the email box out while alert emails can't be sent (no email service or postal address)", async () => {
    const html = await render("en", ROW, false);
    expect(html).not.toContain("class=ca");
    expect(html).not.toContain("/api/company-alerts");
    expect(html.match(/<ul role=list class=jb>/g)).toHaveLength(2);
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("MAIL_POSTAL_ADDRESS", "");
    vi.stubEnv("EMAIL_POSTAL_ADDRESS", "");
    resetEnvForTests();
    expect(companyAlertsOn()).toBe(false);
    expect(await renderCompany("en", ROW, TEST_ASSETS)).not.toContain("class=ca");
    vi.stubEnv("RESEND_API_KEY", "re_test");
    vi.stubEnv("EMAIL_FROM", "Otto <otto@example.com>");
    resetEnvForTests();
    expect(companyAlertsOn()).toBe(false);
    vi.stubEnv("MAIL_POSTAL_ADDRESS", "1 Test Street");
    expect(companyAlertsOn()).toBe(true);
    vi.stubEnv("RESEND_API_KEY", "");
    vi.stubEnv("EMAIL_FROM", "");
    vi.stubEnv("MAIL_POSTAL_ADDRESS", "");
    resetEnvForTests();
  });

  it("prints the same bytes for the same row, so an unchanged company never rewrites its cache entry", async () => {
    for (const locale of ENABLED_LOCALES) {
      const first = await render(locale);
      expect(await render(locale, copy(ROW)), locale).toBe(first);
    }
  });

  // 8 related companies and the A to Z link (2026-12-15) added about 0.7 KB raw; the email alert form (2026-12-17)
  // about 1.4 KB more.
  it("stays in its byte budget with 20 jobs and 8 related companies: English 16.5 KB, the others 17.5 KB", async () => {
    for (const locale of ENABLED_LOCALES) {
      const html = await render(locale, withRelated());
      const raw = Buffer.byteLength(html);
      expect(raw, locale).toBeLessThanOrEqual(locale === "en" ? 16.5 * 1024 : 17.5 * 1024);
      expect(gzipSync(html).length, locale).toBeLessThanOrEqual(5 * 1024);
    }
  });

  it("keeps a company with no jobs out of search, and says it has none", async () => {
    const empty = copy(ROW);
    empty.jobs = 0;
    empty.detail = { jobs: [], families: [], cities: [] };
    const html = await render("en", empty);
    expect(html).toContain('<meta name=robots content="noindex, follow">');
    expect(html).toContain("No open jobs right now. New ones come in every day.");
    expect(html).not.toContain("class=jb");
    // Nothing opens a new tab, so no note says so.
    expect(html).not.toContain("<p id=nt hidden>");
    const page = await companyPageFor("en", "pwc", reader(empty), TEST_ASSETS);
    expect(page).toMatchObject({ status: 200, noindex: true });
  });

  it("links only to pages that exist, in every language", async () => {
    const app = new Set([
      ...ENABLED_LOCALES.flatMap((locale) => PAGE_KEYS.map((key) => localizedPath(locale, key))),
      ...ENABLED_LOCALES.map((locale) => localizedPath(locale, "/ats/workday")),
      // The language picker: this page in each language.
      ...ENABLED_LOCALES.map((locale) => localizedPath(locale, "/companies/pwc")),
      // The A to Z directory's page for its letter, and the related companies' pages.
      ...ENABLED_LOCALES.map((locale) => localizedPath(locale, "/companies/a-z/p")),
      ...ENABLED_LOCALES.flatMap((locale) =>
        RELATED.map((other) => localizedPath(locale, `/companies/${other.slug}`)),
      ),
      ROUTES.studio,
    ]);
    for (const locale of ENABLED_LOCALES) {
      const page = new URL(localizedPath(locale, "/companies/pwc"), ORIGIN);
      const html = await render(locale, withRelated());
      const broken = siteLinks(html, page)
        .map((url) => url.pathname)
        .filter((path) => !app.has(path) && path !== page.pathname);
      expect(broken, locale).toEqual([]);
    }
  });
});

describe("a company page's search title and links to other companies", () => {
  const title = (html: string) => decode(/<title>(.*?)<\/title>/.exec(html)?.[1] ?? "");
  const description = (html: string) =>
    decode(/<meta name=description content="?([^">]*)/.exec(html)?.[1] ?? "");

  it("names the open-job count and the row's month, shaped like the searches it answers", async () => {
    expect(title(await render("en", withRelated()))).toBe(
      "PwC careers: 392 open jobs (Dec 2026) · Otto Sensei",
    );
    const one = { ...withRelated(), jobs: 1 };
    expect(title(await render("en", one))).toBe("PwC careers: 1 open job (Dec 2026) · Otto Sensei");
    for (const locale of ENABLED_LOCALES) {
      const shown = title(await render(locale, withRelated()));
      expect(shown, locale).toContain("392");
      expect(shown, locale).toContain("2026");
      expect(shown.length, locale).toBeLessThanOrEqual(65);
    }
  });

  it("drops the month from a long name's title, and the number when there is no open job", async () => {
    const long = { ...withRelated(), name: "Cleveland Clinic Foundation Health System" };
    expect(title(await render("en", long))).toBe(
      "Cleveland Clinic Foundation Health System careers: 392 open jobs · Otto Sensei",
    );
    const empty = { ...withRelated(), jobs: 0 };
    expect(title(await render("en", empty))).toBe("PwC careers and open jobs · Otto Sensei");
    expect(title(await render("fr", empty))).toBe(
      "PwC recrutement et offres d'emploi · Otto Sensei",
    );
  });

  it("says which hiring system to apply on, and not for a remote job feed", async () => {
    expect(description(await render("en"))).toContain("Apply on Workday:");
    const feed = { ...copy(ROW), source: "himalayas" as const };
    const html = await render("en", feed);
    expect(description(html)).toBe(
      "392 open jobs at PwC, checked daily on its careers page and public job boards. Where they are, the hiring system it uses and how to apply.",
    );
  });

  // 2026-12-16: it said "its own careers page" when some or all jobs came from Himalayas, Jobicy or Remote OK.
  it("says where its jobs come from: its careers page only when every one is from its hiring system", async () => {
    const from = async (locale: Locale, sources: CompanyPageData["sources"]) => {
      const html = await render(locale, { ...copy(ROW), sources });
      return { description: description(html), text: visibleText(html) };
    };
    const careers = await from("en", ["workday", "greenhouse"]);
    expect(careers.text).toContain(
      "392 open jobs at PwC, read every day from its own careers page.",
    );
    const mixed = await from("en", ["workday", "jobicy"]);
    expect(mixed.text).toContain(
      "392 open jobs at PwC, read every day from its careers page and public job boards.",
    );
    expect(mixed.description).not.toContain("own careers page");
    const boards = await from("en", ["himalayas", "remoteok"]);
    expect(boards.text).toContain("392 open jobs at PwC, read every day from public job boards.");
    expect(boards.description).toBe(
      "392 open jobs at PwC, checked daily on public job boards. Where they are and how to apply.",
    );
    for (const locale of ENABLED_LOCALES) {
      const [own, some] = await Promise.all([
        from(locale, ["workday"]),
        from(locale, ["workday", "jobicy"]),
      ]);
      expect(some.text, locale).not.toBe(own.text);
      expect(some.description, locale).not.toBe(own.description);
    }
  });

  it("dates the page by the day its row was built, in the page's language", async () => {
    const built = { ...copy(ROW), built: "2026-12-16" };
    expect(await render("en", built)).toContain(
      "<p>Updated <time datetime=2026-12-16>Dec 16, 2026</time></p>",
    );
    expect(await render("de", built)).toContain("Aktualisiert am <time datetime=2026-12-16>");
    expect(await render("en")).not.toContain("<time");
  });

  it("links its related companies and its letter of the A to Z directory, and works without them", async () => {
    const html = await render("en", withRelated());
    expect(html).toContain(
      "<h2 id=more-title>Other companies hiring</h2><ul role=list class=tl><li><a href=/companies/pacific-company-0>Pacific Company 0</a><span>10 jobs</span>",
    );
    expect(html).toContain("<p><a href=/companies/a-z/p>Every company starting with P</a></p>");
    expect(await render("es", withRelated())).toContain(
      "<a href=/es/companies/a-z/p>Todas las empresas que empiezan por P</a>",
    );
    const old = await render("en");
    expect(old).not.toContain("class=tl><li><a href=/companies/");
    expect(old).toContain("<a href=/companies/a-z/p>");
    const digits = { ...copy(ROW), slug: "3m" };
    expect(await render("en", digits)).toContain(
      "<a href=/companies/a-z/0-9>Every company starting with 0–9</a>",
    );
  });
});

describe("the company route's answer", () => {
  it("renders a known company in a published language", async () => {
    for (const segment of ["en", "es", "pt-br", "fr", "de"]) {
      const read = reader();
      const page = await companyPageFor(segment, "pwc", read, TEST_ASSETS);
      expect(page.status, segment).toBe(200);
      expect(page.noindex, segment).toBe(false);
      expect(read).toHaveBeenCalledWith("pwc");
    }
  });

  it("is a noindex 404 for an unknown language or a slug that can't be one, without reading the database", async () => {
    for (const [segment, slug] of [
      ["xx", "pwc"],
      ["pt-BR", "pwc"],
      ["en", "Not A Slug"],
      ["de", "a".repeat(81)],
    ]) {
      const read = reader();
      const page = await companyPageFor(segment!, slug!, read, TEST_ASSETS);
      expect(page.status, `${segment}/${slug}`).toBe(404);
      expect(page.noindex).toBe(true);
      expect(page.html).toContain('<meta name=robots content="noindex, follow">');
      expect(page.html).not.toContain("rel=canonical");
      expect(read).not.toHaveBeenCalled();
    }
    const bad = await companyPageFor("xx", "pwc", reader(), TEST_ASSETS);
    expect(bad.html).toMatch(/<html lang=en>.*Page not found/s);
  });

  it("is a 404 in a language that doesn't publish company pages, without reading the database", async () => {
    const published = vi
      .spyOn(publish, "isPublished")
      .mockImplementation(async (locale) => locale !== "fr");
    try {
      const read = reader();
      const page = await companyPageFor("fr", "pwc", read, TEST_ASSETS);
      expect(page.status).toBe(404);
      expect(page.html).toMatch(/<html lang=fr>/);
      expect(read).not.toHaveBeenCalled();
      expect((await companyPageFor("de", "pwc", read, TEST_ASSETS)).status).toBe(200);
    } finally {
      published.mockRestore();
    }
  });

  it("is a 404 in the page's language for a slug no company has", async () => {
    const page = await companyPageFor("de", "no-such-company", reader(), TEST_ASSETS);
    expect(page.status).toBe(404);
    const site = await loadMessages("de", "site");
    expect(page.html).toContain(site.notFound.title);
    expect(page.html).toContain(TEST_ASSETS.otto.worried);
  });

  it("throws when the read fails, so ISR keeps the last good page", async () => {
    const read = vi.fn<CompanyReader>(async () => {
      throw new Error("the read failed");
    });
    await expect(companyPageFor("en", "pwc", read, TEST_ASSETS)).rejects.toThrow("the read failed");
  });

  it("names the analytics route as the App Router did", () => {
    expect(companyRoute("en")).toBe("/companies/[slug]");
    expect(companyRoute("es")).toBe("/[lang]/companies/[slug]");
  });
});

describe("links into company pages", () => {
  it("are plain <a>, never next/link, in every language", () => {
    for (const href of [
      "/companies/pwc",
      "/de/companies/pwc",
      "/companies/pwc?ref=x",
      "/en/companies/pwc/",
    ]) {
      expect(isLeanPath(href), href).toBe(true);
      const html = renderToStaticMarkup(createElement(IntentLink, { href }, "x"));
      expect(html, href).toBe(`<a href="${href}">x</a>`);
    }
    // The companies hub is lean too (startup-jobs.test.ts); a deeper address is not a page.
    expect(isLeanPath("/companies/pwc/jobs")).toBe(false);
  });

  it("from a job row on a startup jobs page, with the company named and its YC batch", async () => {
    const t = await loadMessages("es", "jobPages");
    const href = localizer("es", await publish.publishedPages("es"));
    const job = { ...ROW.detail.jobs[0]!, remote: true, yc: "W24", location: "Madrid · Lisboa" };
    const html = JobCard({
      title: "Ofertas",
      jobs: [job],
      more: { href: "/es?startup=1", label: "Ver" },
      t,
      format: formatFor("es"),
      href,
      boardHref: (params) => `/es?${new URLSearchParams(params)}`,
    }).value;
    expect(html).toContain(
      `<p><a href=/es/companies/pwc>PwC</a><span title="Madrid · Lisboa">Madrid +1</span><span>${t.card.remote}</span><em>YC W24</em></p>`,
    );
  });
});
