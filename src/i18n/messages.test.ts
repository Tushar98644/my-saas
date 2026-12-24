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

const englishFiles = () =>
  readdirSync(ENGLISH_DIR)
    .filter((file) => file.endsWith(".json"))
    .map((file) =>
      file.slice(0, -5).replace(/-(\w)/g, (_, letter: string) => letter.toUpperCase()),
    );

const SAME_AS_ENGLISH: Record<Exclude<Locale, "en">, ReadonlySet<string>> = {
  es: new Set([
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
    "crumb",
    "index.eyebrow",
    "footer.links.blog",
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
    "part.oceania",
    "nav.pro",
    "pay.ote",
    "kind.marketing",
    "crumb",
    "index.eyebrow",
    "article.checklist",
    "footer.links.blog",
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
    "rail.short.junior",
    "rail.short.senior",
    "rail.short.lead",
    "questions",
    "part.europe",
    "nav.pro",
    "pay.ote",
    "level.junior",
    "level.senior",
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
    "crumb",
    "index.eyebrow",
    "article.checklist",
    "footer.links.blog",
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
    "kind.marketing",
    "search.inPlace",
    "jobs.label",
    "h1",
    "jobs.found.place",
    "jobs.found.all",
    "jobs.job",
    "alert.group.eu",
    "tour.job",
    "statuses.interview",
    "filters.interview",
    "board.columns.interview",
    "myJobs.stages.interview",
    "cards.level",
    "cards.remote",
    "cards.hybrid",
    "updates.weekly.remote",
    "companyAlerts.digest.remote",
    "review.guestJobs.remote",
    "crumb",
    "index.eyebrow",
    "footer.links.blog",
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
    const alike = new Set(problems().map((problem) => problem.replace(/^\w+\.|: .*$/g, "")));
    expect([...SAME_AS_ENGLISH[locale]].filter((key) => !alike.has(key))).toEqual([]);
  });

  it("publishes a page only once every namespace it reads is translated", async () => {
    const translated = await translationsFor(locale);
    const published = await publishedPages(locale);
    for (const key of PAGE_KEYS) {
      const missing = pageNamespaces(key).filter((namespace) => !(namespace in translated));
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
