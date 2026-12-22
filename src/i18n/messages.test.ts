import { readdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";
import { checkMessages } from "./check";
import { ENABLED_LOCALES, LOCALES, type Locale } from "./config";
import { englishMessages, loadMessages, NAMESPACES, translationsFor } from "./messages";
import { PAGE_KEYS, pageNamespaces, type PageKey } from "./pages";
import { publishedPages } from "./publish";
import { hasBlogIn } from "@/content/blog/translations";

const ENGLISH_DIR = fileURLToPath(new URL("../data/texts/en", import.meta.url));

// The pages P2 and P5 translated, and sign-in (with the app, P3).
const MARKETING_CORE: readonly PageKey[] = [
  "/",
  "/pricing",
  "/job-match",
  "/free-tools",
  "/resume-builder",
  "/job-application-tracker",
  "/students",
  "/about",
  "/login",
  "/privacy",
  "/terms",
  "/refunds",
  "/acceptable-use",
  "/resume-examples",
  "/resume-templates",
  "/ats",
  "/compare",
];
const TRANSLATED = LOCALES.filter((locale): locale is Exclude<Locale, "en"> => locale !== "en");
const en = englishMessages();

// A namespace's file is its key in kebab case: job-match.json holds jobMatch; match-reasons.json holds matchReasons.
const englishFiles = () =>
  readdirSync(ENGLISH_DIR)
    .filter((file) => file.endsWith(".json"))
    .map((file) =>
      file.slice(0, -5).replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase()),
    );

// Words that read the same in English and this language, by path within their namespace.
const SAME_AS_ENGLISH: Record<Exclude<Locale, "en">, ReadonlySet<string>> = {
  es: new Set([
    // The job board: words this language borrows, names of places, and templates that read the same.
    "rail.short.junior",
    "rail.short.senior",
    "tools.aiCheck.find",
    "part.asia",
    "nav.pro",
    "pay.ote",
    "level.junior",
    "level.senior",
    "kind.marketing",
    "kind.legal",
    "panel.visa",
    "panel.levelWord.junior",
    "panel.levelWord.senior",
    // blog: "Blog" (and "Checklist") are the words these languages use.
    "crumb",
    "index.eyebrow",
    "footer.links.blog",
    // jobPages: brand names, and words these languages borrow from English.
    "familyWords.marketing",
    "familyWords.legal",
    "card.yc",
    "company.eyebrowYc",
    "tool.tones.formal",
    "families.marketing",
    "families.legal",
    "majorGroups.23",
    "design.color",
    "design.densities.normal",
    "questions.no",
    "footer.groups.legal",
    "offer.popular",
    "pro.popular",
    "feedback.kinds.idea",
    "title",
  ]),
  "pt-BR": new Set([
    // The job board: words this language borrows, names of places, and templates that read the same.
    "part.oceania",
    "nav.pro",
    "pay.ote",
    "kind.design",
    "kind.marketing",
    // blog: "Blog" (and "Checklist") are the words these languages use.
    "crumb",
    "index.eyebrow",
    "article.checklist",
    "footer.links.blog",
    // jobPages: brand names, and words these languages borrow from English.
    "familyWords.design",
    "familyWords.marketing",
    "card.yc",
    "company.eyebrowYc",
    "tool.tones.formal",
    "families.design",
    "families.marketing",
    "card.via",
    "example.via",
    "dialog.status",
    "design.title",
    "design.densities.normal",
    "links.title",
    "projects.link",
    "nav.menu",
    "history.item",
    "history.status",
    "offer.popular",
    "pro.popular",
    "title",
    "sendItems.places.links",
  ]),
  fr: new Set([
    // The job board: words this language borrows, names of places, and templates that read the same.
    "rail.short.junior",
    "rail.short.senior",
    "rail.short.lead",
    "questions",
    "part.europe",
    "nav.pro",
    "pay.ote",
    "level.junior",
    "level.senior",
    "kind.design",
    "kind.marketing",
    "kind.finance",
    "region.europe",
    "search.quick.analyst",
    "jobs.pages",
    "panel.visa",
    "panel.levelWord.junior",
    "panel.levelWord.senior",
    "panel.levelWord.lead",
    "alert.group.europe",
    // blog: "Blog" (and "Checklist") are the words these languages use.
    "crumb",
    "index.eyebrow",
    "article.checklist",
    "footer.links.blog",
    // jobPages: brand names, and words these languages borrow from English.
    "familyWords.design",
    "familyWords.marketing",
    "familyWords.finance",
    "card.yc",
    "company.eyebrowYc",
    "families.design",
    "families.marketing",
    "families.finance",
    "levels.senior",
    "searchLevels.lead",
    "groups.europe",
    "card.via",
    "example.via",
    "hub.notes",
    "dialog.notes",
    "reader.question",
    "history.versions",
    "versions.title",
    "design.densities.compact",
    "chips.vague",
    "certifications.date",
    "extras.date",
    "extras.kinds.awards.date.label",
    "extras.kinds.volunteering.date.label",
    "extras.kinds.publications.name",
    "extras.kinds.publications.date.label",
    "extras.kinds.custom.date.label",
    "nav.menu",
    "video.pause",
    "history.date",
    "title",
    "sections.certifications",
    "toast.region",
    "guide.sourcesTitle",
    "page.sources",
    "formatsTitle",
    "regions.ca",
    "card.verdicts.ok",
    "result.places.certifications",
    "reasons.places.certifications",
    "versions.suggested",
  ]),
  de: new Set([
    // The job board: words this language borrows, names of places, and templates that read the same.
    "rail.short.junior",
    "rail.short.senior",
    "rail.short.lead",
    "website",
    "unitRemote",
    "inCurrency",
    "nav.tools",
    "nav.pro",
    "pay.ote",
    "level.junior",
    "level.senior",
    "workplace.remote",
    "workplace.hybrid",
    "kind.design",
    "kind.marketing",
    "search.inPlace",
    "jobs.label",
    "h1",
    "jobs.found.place",
    "jobs.found.all",
    "jobs.job",
    "alert.group.eu",
    "tour.job",
    // My jobs and the job cards: German says Interview, Level, Remote and Hybrid too.
    "statuses.interview",
    "filters.interview",
    "board.columns.interview",
    "myJobs.stages.interview",
    "cards.level",
    "cards.remote",
    "cards.hybrid",
    // emails: "Remote" is the word German job posts use.
    "updates.weekly.remote",
    "companyAlerts.digest.remote",
    // studio: the same word on the signed-out matches.
    "review.guestJobs.remote",
    // blog: "Blog" (and "Checklist") are the words these languages use.
    "crumb",
    "index.eyebrow",
    "footer.links.blog",
    // jobPages: brand names, and words these languages borrow from English.
    "stats.remote",
    "stats.hybrid",
    "card.yc",
    "company.eyebrowYc",
    "filters.remoteMode",
    "filters.hybrid",
    "levels.senior",
    "families.design",
    "families.marketing",
    "groups.eu",
    "card.level",
    "majorGroups.11",
    "meta.jobs",
    "nav.jobs",
    "rename.name",
    "library.sorts.name",
    "card.remote",
    "page.board",
    "dialog.status",
    "when.interview",
    "when.in",
    "hub.remote",
    "move.optional",
    "links.title",
    "links.optional",
    "links.name",
    "projects.link",
    "education.details",
    "extras.details",
    "extras.kinds.custom.detail.label",
    "nav.dashboard",
    "video.pause",
    "history.status",
    "title",
    "optional",
    "feedback.kinds.bug",
    "card.verdicts.ok",
    "sendItems.places.links",
    "reasons.outsidePlaces.other",
    "versions.suggested",
  ]),
};

describe("English messages", () => {
  it("has a file per namespace and nothing else", () => {
    expect(englishFiles().sort()).toEqual([...NAMESPACES].sort());
  });

  it("has no empty text, bad tags or plural forms English doesn't use", () => {
    expect(checkMessages("en", en)).toEqual([]);
  });
});

describe.each(TRANSLATED)("%s messages", (locale) => {
  it("holds English namespaces only", async () => {
    const translated = await translationsFor(locale);
    for (const namespace of Object.keys(translated)) expect(NAMESPACES).toContain(namespace);
  });

  it("matches English key for key, with the same placeholders, tags and needed plural forms", async () => {
    const translated = await translationsFor(locale);
    const problems = (same?: ReadonlySet<string>) =>
      Object.entries(translated).flatMap(([namespace, messages]) =>
        checkMessages(locale, messages, en[namespace as keyof typeof en], same).map(
          (problem) => `${namespace}.${problem}`,
        ),
      );
    expect(problems(SAME_AS_ENGLISH[locale])).toEqual([]);
    // Every key of the list is still needed: without the list, each one is a problem.
    const alike = new Set(problems().map((problem) => problem.replace(/^\w+\.|: .*$/g, "")));
    expect([...SAME_AS_ENGLISH[locale]].filter((key) => !alike.has(key))).toEqual([]);
  });

  it("publishes a page only once every namespace it reads is translated", async () => {
    const translated = await translationsFor(locale);
    const published = await publishedPages(locale);
    for (const key of PAGE_KEYS) {
      const missing = pageNamespaces(key).filter((namespace) => !(namespace in translated));
      // The blog also needs translated articles (src/content/blog/translations.ts).
      expect(published.has(key), `${key} (missing: ${missing.join(", ")})`).toBe(
        ENABLED_LOCALES.includes(locale) &&
          missing.length === 0 &&
          (key !== "/blog" || hasBlogIn(locale)),
      );
    }
  });

  it("publishes the marketing core and the guides (P2, P5)", async () => {
    const published = await publishedPages(locale);
    expect(MARKETING_CORE.filter((key) => !published.has(key))).toEqual([]);
  });
});

describe("loadMessages", () => {
  it("reads English for a namespace a locale hasn't translated yet", async () => {
    expect(await loadMessages("en", "common")).toBe(en.common);
    for (const locale of TRANSLATED) {
      const translated = await translationsFor(locale);
      if (!("common" in translated)) expect(await loadMessages(locale, "common")).toBe(en.common);
    }
  });
});
