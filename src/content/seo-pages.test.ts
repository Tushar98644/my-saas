import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { fullTitle } from "@/components/site/page-metadata";
import { isLeanPath } from "@/lean/paths";
import { siteFooterColumns } from "@/components/site/site-links";
import { BRAND } from "@/config/brand";
import { PRICES_USD, PRO_PRICE_COMPARISON } from "@/config/plans";
import { LOCALES } from "@/i18n/config";
import { HIRING_SYSTEMS } from "@/features/jobs/lib/ats/systems";
import { SEO_LIMITS } from "@/lib/seo/limits";
import {
  ATS_GUIDES,
  ATS_IDS,
  GENERAL_ADVICE,
  INDEXED_ATS_GUIDES,
  MIN_INDEXED_NOTES,
  TOPIC_ORDER,
  atsGuide,
  guideDescription,
  guideHeadline,
  guideSources,
  isAtsId,
  isIndexed,
  readsFiles,
  topTip,
} from "./ats";
import {
  COMPETITORS,
  COMPETITORS_CHECKED,
  type CompareCell,
  REZI_PRO_USD,
  bothHaveFreePlans,
  choices,
  competitorBySlug,
  ottoReasons,
} from "./compare";
import { englishMessages } from "@/i18n/messages";
import { pageKey } from "@/i18n/pages";
import { CHROME_STORE_URL } from "@/features/extension/lib/store";
import { HUB_TOOLS, claudeCodeCommand, servedHubTools } from "./free-tools";
import { atsGuideJsonLd, breadcrumbJsonLd, compareJsonLd } from "./json-ld";
import { llmsTxt } from "./llms";
import {
  BULLET_CHECKER_PAGE,
  FREE_TOOLS_PAGE,
  FREE_TOOL_PAGES,
  HOME_PAGE,
  JOB_MATCH_PAGE,
  RELATED,
  RESUME_CHECKER_PAGE,
  RESUME_EXAMPLES_PAGE,
  RESUME_TEMPLATES_PAGE,
  TOOL_PAGES,
  TRACKER_PAGE,
  atsGuidePage,
  comparePage,
  freeToolsCopy,
  inHandPages,
  isServed,
  pricingPage,
  seoPages,
} from "./pages";
import { BLOG_ARTICLES } from "./blog";
import { ROLE_EXAMPLES } from "./examples";
import { competitorsIn } from "./locales";
import {
  FREE_TOOLS_UPDATED,
  OTTO_JOBS_MCP_PATH,
  PRODUCT_PAGES_UPDATED,
  SEO_PAGES_UPDATED,
  BOARD_PATHS,
  SEO_PATHS,
  STUDENTS_PAGE_UPDATED,
  ABOUT_PAGE_UPDATED,
} from "./paths";

const BASE = "https://www.ottosensei.com";
// The hub and the tool pages it lists, served on this branch or not.
const HUB_PAGES = [FREE_TOOLS_PAGE, ...FREE_TOOL_PAGES];
const LOCAL_ONLY =
  /₹|\blakh|\bcrore|mumbai|delhi|bengaluru|bangalore|chennai|hyderabad|pune|kolkata|diwali/i;
const PROMISES =
  /you will (?:pass|get)|beat the ats|ats[- ]proof|100% ats|guaranteed? (?:an? )?(?:interview|job|pass)/i;
const DISPARAGING = /\b(?:worse|terrible|scam|overpriced|rip-?off|useless|bad)\b/i;

const cellText = (cell: CompareCell | undefined) => `${cell?.answer ?? ""} ${cell?.detail ?? ""}`;

function allCompareText(): string {
  return COMPETITORS.flatMap((c) => [
    c.summary,
    c.pickThem,
    c.pickOtto,
    ...c.strengths,
    ...c.rows.flatMap((row) => [row.label, cellText(row.otto), cellText(row.them)]),
    ...c.differences.flatMap((note) => [note.title, note.text]),
    ...c.extras.flatMap((note) => [note.title, note.text]),
  ]).join("\n");
}

describe("ATS guides", () => {
  it("has one guide per hiring system Otto has notes on, in the same order", () => {
    expect(ATS_IDS).toEqual(Object.keys(HIRING_SYSTEMS));
    expect(ATS_GUIDES.map((guide) => guide.id)).toEqual(ATS_IDS);
    expect(isAtsId("greenhouse")).toBe(true);
    expect(isAtsId("toString")).toBe(false);
    expect(isAtsId("linkedin")).toBe(false);
  });

  it("shows every sourced note exactly once, grouped by topic in a fixed order", () => {
    for (const guide of ATS_GUIDES) {
      const shown = guide.sections.flatMap((section) => section.notes);
      expect(new Set(shown)).toEqual(new Set(HIRING_SYSTEMS[guide.id].notes));
      expect(shown).toHaveLength(HIRING_SYSTEMS[guide.id].notes.length);
      const order = guide.sections.map((section) => TOPIC_ORDER.indexOf(section.topic));
      expect(order).toEqual([...order].sort((a, b) => a - b));
    }
  });

  it("introduces each system in plain sentences, with how to spot its links", () => {
    for (const guide of ATS_GUIDES) {
      expect(guide.what, guide.name).toMatch(new RegExp(`^${guide.name.split(" ")[0]}`));
      expect(guide.what.endsWith("."), guide.name).toBe(true);
      expect(guide.spot, guide.name).toMatch(/\b[a-z0-9-]+\.(?:com|net|co|io)\b|_jid=/);
    }
  });

  it("lists each source once, with the topics it backs", () => {
    const sources = guideSources(atsGuide("greenhouse"));
    expect(sources.map((source) => source.url)).toEqual([
      ...new Set(HIRING_SYSTEMS.greenhouse.notes.map((note) => note.source.url)),
    ]);
    for (const guide of ATS_GUIDES) {
      for (const source of guideSources(guide)) {
        expect(new URL(source.url).protocol).toBe("https:");
        expect(source.topics.length).toBeGreaterThan(0);
      }
    }
  });

  it("gives each source on a page its own label, by topic when two share a name", () => {
    for (const guide of ATS_GUIDES) {
      const labels = guideSources(guide).map((source) => source.label);
      expect(new Set(labels).size, guide.name).toBe(labels.length);
    }
    expect(guideSources(atsGuide("workday")).map((source) => source.label)).toEqual([
      "Workday docs on how it reads your file",
      "Workday docs on screening questions",
      "Workday HiredScore release notes",
    ]);
    expect(guideSources(atsGuide("taleo")).map((source) => source.label)).toEqual([
      "Oracle Taleo docs on how recruiters search it and how it reads your file",
      "Oracle Taleo docs on screening questions",
      "Oracle Taleo docs on screening questions (2)",
    ]);
    expect(guideSources(atsGuide("lever"))).toEqual([
      { ...HIRING_SYSTEMS.lever.notes[0]?.source, topics: ["ai"] },
      { ...HIRING_SYSTEMS.lever.notes[1]?.source, topics: ["file"] },
    ]);
    expect(guideSources(atsGuide("workday")).map((source) => Boolean(source.byTopic))).toEqual([
      true,
      true,
      false,
    ]);
  });

  it("leads each index card with a tip that changes the resume, and reads on its own", () => {
    expect(topTip(atsGuide("workday"))).toBe("Check every field it fills in before you submit.");
    expect(topTip(atsGuide("greenhouse"))).toBe(
      "Use one column under 2.5 MB, with contact details in the main text.",
    );
    const knockout = HIRING_SYSTEMS.recruitee.notes.slice(0, 1);
    expect(knockout[0]?.todo).toMatch(/^Answer these /);
    expect(topTip({ notes: knockout })).toBe(
      "Answer screening questions truthfully, and the same way every time.",
    );
    expect(topTip(atsGuide("recruitee"))).toBe(
      "Use one column of real text, with your email in the main text.",
    );
    expect(topTip(atsGuide("bamboohr"))).toBe(HIRING_SYSTEMS.bamboohr.notes[0]?.todo);
    for (const guide of ATS_GUIDES) {
      expect(topTip(guide), guide.name).not.toBe("");
      expect(topTip(guide), guide.name).not.toMatch(/\b(?:these|those)\b/i);
    }
  });

  it("knows which guides have no sourced notes on file reading", () => {
    expect(readsFiles(atsGuide("greenhouse"))).toBe(true);
    expect(readsFiles(atsGuide("ashby"))).toBe(false);
  });

  it("promises how a system reads your resume only when a note covers it", () => {
    for (const guide of ATS_GUIDES) {
      const page = atsGuidePage(guide);
      const reads = /reads your resume/;
      expect(reads.test(guideHeadline(guide)), guide.name).toBe(readsFiles(guide));
      expect(reads.test(page.title), guide.name).toBe(readsFiles(guide));
    }
    expect(guideHeadline(atsGuide("workday"))).toBe("How Workday reads your resume");
    expect(guideHeadline(atsGuide("ashby"))).toBe("What Ashby does with your application");
  });

  it("keeps guides with a single sourced note out of search", () => {
    for (const guide of ATS_GUIDES) {
      const indexed = guide.notes.length >= MIN_INDEXED_NOTES;
      expect(isIndexed(guide), guide.name).toBe(indexed);
      expect(Boolean(atsGuidePage(guide).noindex), guide.name).toBe(!indexed);
    }
    const lever = atsGuide("lever");
    const thin = { ...lever, notes: lever.notes.slice(0, 1) };
    expect(isIndexed(thin)).toBe(false);
    expect(atsGuidePage(thin).noindex).toBe(true);
    expect(isIndexed(lever)).toBe(true);
  });

  it("keeps the general advice general: no promises", () => {
    for (const tip of GENERAL_ADVICE) {
      expect(`${tip.title} ${tip.text}`).not.toMatch(PROMISES);
      expect(tip.text.endsWith(".")).toBe(true);
    }
  });
});

describe("comparisons", () => {
  it("has unique slugs and finds each by its slug only", () => {
    const slugs = COMPETITORS.map((competitor) => competitor.slug);
    expect(new Set(slugs).size).toBe(slugs.length);
    for (const slug of slugs) expect(competitorBySlug(slug)?.slug).toBe(slug);
    expect(competitorBySlug("resume-worded")).toBeUndefined();
  });

  it("cites only the competitor's own https pages, each checked on a stated day or as listed that month", () => {
    const days = COMPETITORS.map((competitor) => competitor.checked);
    for (const day of days) expect(day).toMatch(/^2026-\d{2}-\d{2}$/);
    expect(COMPETITORS_CHECKED).toBe([...days].sort().at(-1));
    for (const competitor of COMPETITORS) {
      const home = new URL(competitor.site).hostname.replace(/^www\./, "");
      expect(competitor.sources.length).toBeGreaterThan(0);
      for (const source of competitor.sources) {
        const url = new URL(source.url);
        expect(url.protocol).toBe("https:");
        const host = url.hostname.replace(/^www\./, "");
        expect(host === home || host.endsWith(`.${home}`), source.url).toBe(true);
      }
    }
  });

  it("says what each competitor does well, and stays neutral", () => {
    for (const competitor of COMPETITORS) {
      expect(competitor.strengths.length, competitor.name).toBeGreaterThanOrEqual(3);
      expect(competitor.differences.length, competitor.name).toBeGreaterThan(0);
    }
    expect(allCompareText()).not.toMatch(DISPARAGING);
    expect(allCompareText()).not.toMatch(PROMISES);
  });

  it("writes each pick as the end of “Pick <name> if”, Otto first", () => {
    for (const competitor of COMPETITORS) {
      const [otto, them] = choices(competitor);
      expect(otto).toEqual({ name: BRAND.shortName, clause: competitor.pickOtto });
      expect(them).toEqual({ name: competitor.name, clause: competitor.pickThem });
      for (const clause of [competitor.pickOtto, competitor.pickThem]) {
        expect(clause, competitor.name).toMatch(/^you[ ']/);
        expect(clause.endsWith("."), competitor.name).toBe(true);
      }
      expect(bothHaveFreePlans(competitor), competitor.name).toBe(true);
    }
  });

  it("opens every cell with a short answer the detail doesn't repeat", () => {
    for (const competitor of COMPETITORS) {
      for (const row of competitor.rows) {
        for (const cell of [row.otto, row.them]) {
          const words = cell.answer.split(/\s+/).length;
          expect(words, `${competitor.name} ${row.label}: ${cell.answer}`).toBeGreaterThanOrEqual(
            2,
          );
          expect(words, `${competitor.name} ${row.label}: ${cell.answer}`).toBeLessThanOrEqual(4);
          expect(cell.detail?.startsWith(cell.answer), cell.answer).not.toBe(true);
        }
      }
    }
  });

  it("gives Otto about four reasons per comparison, differences first", () => {
    for (const competitor of COMPETITORS) {
      const reasons = ottoReasons(competitor);
      expect(reasons.length, competitor.name).toBeGreaterThanOrEqual(3);
      expect(reasons.length, competitor.name).toBeLessThanOrEqual(4);
      expect(reasons.slice(0, competitor.differences.length)).toEqual(competitor.differences);
    }
  });

  it("keeps Otto-only facts apart from claims about the other product", () => {
    for (const competitor of COMPETITORS) {
      for (const note of competitor.extras) {
        expect(`${note.title} ${note.text}`, competitor.name).not.toContain(competitor.name);
      }
      const titles = [...competitor.differences, ...competitor.extras].map((note) => note.title);
      expect(new Set(titles).size, competitor.name).toBe(titles.length);
    }
  });

  it("cites the Jobscan tutorial for its match-rate method and limits its ATS detection", () => {
    const jobscan = competitorBySlug("jobscan")!;
    expect(jobscan.sources.map((source) => source.url)).toContain(
      "https://www.jobscan.co/jobscan-tutorial",
    );
    expect(cellText(jobscan.rows.find((row) => row.label === "Score")?.them)).toContain(
      "only when the post asks for an advanced degree",
    );
    expect(cellText(jobscan.rows.find((row) => row.label === "Hiring systems")?.them)).toContain(
      "when it recognizes",
    );
  });

  it("titles each comparison for people after an alternative, naming the brand once", () => {
    for (const competitor of COMPETITORS) {
      const page = comparePage(competitor);
      expect(page.title).toBe(
        competitor.search?.title ??
          `${competitor.name} alternative: ${BRAND.name} vs ${competitor.name} compared`,
      );
      expect(page.absoluteTitle).toBe(true);
    }
  });

  it("answers Kickresume's buyer searches in English only", async () => {
    const kickresume = competitorBySlug("kickresume");
    expect(comparePage(kickresume!).title).toBe(
      "Kickresume free plan and pricing, compared with Otto Sensei",
    );
    const german = (await competitorsIn("de")).find((c) => c.slug === "kickresume");
    expect(german?.search).toBeUndefined();
  });

  // What each product comes to a month in US dollars, from the prices on its own row: paid month to month, and on
  // its cheapest longer plan.
  const RIVAL_MONTH: Record<string, { monthToMonth: number; lowest: number }> = {
    rezi: { monthToMonth: REZI_PRO_USD, lowest: REZI_PRO_USD },
    zety: { monthToMonth: (25.95 / 28) * (365 / 12), lowest: 5.95 },
    teal: { monthToMonth: (29 / 30) * (365 / 12), lowest: 79 / 3 },
    simplify: { monthToMonth: 39.99, lowest: 89.99 / 3 },
    huntr: { monthToMonth: 40, lowest: 160 / 6 },
    careerflow: { monthToMonth: 23.99, lowest: 172.99 / 12 },
  };
  const LOWER_MONTH_TO_MONTH =
    /lower price month to month|niedrigerer Preis von Monat zu Monat|precio más bajo mes a mes|prix plus bas de mois en mois|preço menor mês a mês/i;
  const LOWER_MONTHLY =
    /lower (monthly price|price (each|a|per) month)|less (each|a|per) month|niedrigerer Monatspreis|precio mensual más bajo|prix mensuel plus bas|preço mensal menor/i;
  const CHEAPEST =
    /cheapest|lowest price|günstigste|niedrigste|más barato|el precio más bajo|le moins cher|le prix le plus bas|mais barato|menor preço/i;

  it.each(LOCALES)(
    "says Otto's price is lower only where the config says so (%s)",
    async (locale) => {
      const ours = PRICES_USD.pro.month;
      const claims: string[] = [];
      for (const { slug, summary, differences, extras, pickOtto } of await competitorsIn(locale)) {
        const copy = JSON.stringify([summary, differences, extras, pickOtto]);
        const monthly = LOWER_MONTHLY.test(copy);
        if (monthly || LOWER_MONTH_TO_MONTH.test(copy)) {
          claims.push(slug);
          expect(RIVAL_MONTH[slug]?.monthToMonth ?? 0, `${slug}: month to month`).toBeGreaterThan(
            ours,
          );
        }
        // With a longer plan that costs less a month than ours, the page has to say "month to month".
        if (monthly)
          expect(RIVAL_MONTH[slug]?.lowest ?? 0, `${slug}: longer plan`).toBeGreaterThan(ours);
        expect(copy, slug).not.toMatch(CHEAPEST);
      }
      // The wording above is really what these pages use.
      expect(claims.sort()).toEqual(Object.keys(RIVAL_MONTH).sort());
    },
  );

  it("writes Otto's prices from the plan config and Rezi's from the same check as pricing", () => {
    expect(REZI_PRO_USD).toBe(PRO_PRICE_COMPARISON.priceUsd);
    const paid = competitorBySlug("jobscan")?.rows.find((row) => row.label === "Paid plans");
    expect(paid?.otto.answer).toBe(`Pro: $${PRICES_USD.pro.month} a month`);
    expect(paid?.otto.detail).toContain(`$${PRICES_USD.pro.week} for 1 week`);
    expect(paid?.otto.detail).toContain(`$${PRICES_USD.pro["3month"]} for 3 months`);
  });
});

describe("public SEO pages", () => {
  const pages = seoPages();

  it("lists every indexed guide and comparison once, under its own section", () => {
    const paths = pages.map((page) => page.path);
    expect(new Set(paths).size).toBe(paths.length);
    expect(paths).toContain(SEO_PATHS.resumeTemplates);
    expect(paths.filter((path) => path.startsWith(`${SEO_PATHS.ats}/`))).toEqual(
      INDEXED_ATS_GUIDES.map((guide) => `${SEO_PATHS.ats}/${guide.id}`),
    );
    expect(pages.some((page) => page.noindex)).toBe(false);
    expect(paths.filter((path) => path.startsWith(`${SEO_PATHS.compare}/`))).toHaveLength(
      COMPETITORS.length,
    );
  });

  it("lists the tool pages after the resume builder, each titled with what people search for", () => {
    expect(pages.slice(0, 1 + TOOL_PAGES.length).map((page) => page.path)).toEqual([
      SEO_PATHS.resumeBuilder,
      SEO_PATHS.applicationTracker,
    ]);
    expect(TOOL_PAGES).toEqual([TRACKER_PAGE]);
    expect(TRACKER_PAGE.title).toMatch(/^Job application tracker/);
    for (const page of TOOL_PAGES) {
      expect(page.lastModified, page.path).toBe(PRODUCT_PAGES_UPDATED);
      expect(page.absoluteTitle, page.path).toBeUndefined();
    }
  });

  it("gives every page a title and description that fit a search result", () => {
    const thin = ATS_GUIDES.filter((guide) => !isIndexed(guide)).map(atsGuidePage);
    const all = [
      HOME_PAGE,
      pricingPage(true),
      pricingPage(false),
      JOB_MATCH_PAGE,
      ...HUB_PAGES,
      ...pages,
    ];
    for (const page of [...all, ...thin]) {
      const title = fullTitle(page);
      const { min, max } = SEO_LIMITS.description;
      expect(title.length, title).toBeLessThanOrEqual(SEO_LIMITS.title);
      expect(title.split(BRAND.name).length - 1, title).toBeLessThanOrEqual(1);
      expect(page.description.length, page.path).toBeGreaterThanOrEqual(min);
      expect(page.description.length, page.path).toBeLessThanOrEqual(max);
    }
    const days = [
      SEO_PAGES_UPDATED,
      PRODUCT_PAGES_UPDATED,
      FREE_TOOLS_UPDATED,
      STUDENTS_PAGE_UPDATED,
      ABOUT_PAGE_UPDATED,
      ...COMPETITORS.map((competitor) => competitor.checked),
      ...ROLE_EXAMPLES.map((example) => example.updated),
      ...BLOG_ARTICLES.map((article) => article.updated),
    ];
    for (const page of pages) expect(days).toContain(page.lastModified);
  });

  it("gives every page its own title and description", () => {
    const all = [
      HOME_PAGE,
      pricingPage(true),
      JOB_MATCH_PAGE,
      ...HUB_PAGES,
      ...ATS_GUIDES.map(atsGuidePage),
    ];
    const unique = [...new Map([...all, ...pages].map((page) => [page.path, page])).values()];
    expect(new Set(unique.map(fullTitle)).size).toBe(unique.length);
    expect(new Set(unique.map((page) => page.description)).size).toBe(unique.length);
  });

  it("names each guide's system and its count of sourced notes in the description", () => {
    for (const guide of ATS_GUIDES) {
      const description = guideDescription(guide);
      const count = guide.notes.length === 1 ? "One sourced note" : `${guide.notes.length} sourced`;
      expect(description, guide.name).toContain(guide.name);
      expect(description, guide.name).toContain(count);
    }
  });

  it("prices the pricing page from the plan config, naming the trial only when it's offered", () => {
    const withTrial = pricingPage(true).description;
    expect(withTrial).toContain(`from $${PRICES_USD.pro.week}`);
    expect(withTrial).not.toContain("Max");
    expect(withTrial).toContain("Try Pro");
    expect(pricingPage(false).description).not.toContain("Try Pro");
  });

  it("uses global copy only", () => {
    // India's in-hand salary pages are local on purpose (rupees, lakh), so they are left out.
    const india = inHandPages().map((page) => page.path);
    const local = (text: string) => india.some((path) => text.includes(path));
    const copy = [
      ...pages
        .filter((page) => !india.includes(page.path))
        .flatMap((page) => [page.title, page.description]),
      ...Object.values(RELATED).map((link) => link.text),
      allCompareText(),
      ...ATS_GUIDES.flatMap((guide) => [guide.what, guide.spot]),
      ...llmsTxt(BASE)
        .split("\n")
        .filter((line) => !local(line)),
    ].join("\n");
    expect(copy).not.toMatch(LOCAL_ONLY);
  });

  it("links the tools and the guides from the site footer", async () => {
    const links = (await siteFooterColumns("en")).flatMap((column) =>
      column.links.map((link) => link.href),
    );
    for (const path of [
      SEO_PATHS.resumeBuilder,
      SEO_PATHS.jobMatch,
      ...TOOL_PAGES.map((page) => page.path),
      SEO_PATHS.resumeExamples,
      SEO_PATHS.resumeTemplates,
      SEO_PATHS.ats,
      SEO_PATHS.compare,
    ]) {
      expect(links).toContain(path);
    }
  });

  it("titles the templates page with what it shows: how many formats are free", () => {
    const templates = pages.find((page) => page.path === SEO_PATHS.resumeTemplates)!;
    expect(templates.title).toBe("ATS resume templates: 6 formats, 2 free");
  });
});

describe("article JSON-LD", () => {
  const publisher = {
    "@type": "Organization",
    "@id": `${BASE}/#organization`,
    name: BRAND.name,
    url: BASE,
    logo: { "@type": "ImageObject", url: `${BASE}/apple-icon` },
  };

  it("files each ATS guide as a tech article dated and sourced like the page", () => {
    for (const guide of ATS_GUIDES) {
      const page = atsGuidePage(guide);
      const data = atsGuideJsonLd(guide, page, BASE);
      expect(data, guide.name).toMatchObject({
        "@context": "https://schema.org",
        "@type": "TechArticle",
        "@id": `${BASE}${page.path}#article`,
        headline: guideHeadline(guide),
        description: page.description,
        url: `${BASE}${page.path}`,
        mainEntityOfPage: `${BASE}${page.path}`,
        dateModified: SEO_PAGES_UPDATED,
        image: `${BASE}/opengraph-image`,
        author: publisher,
        publisher,
        about: [{ "@type": "SoftwareApplication", name: guide.name }],
      });
      expect(data.citation, guide.name).toEqual(
        guideSources(guide).map((source) => ({
          "@type": "CreativeWork",
          name: source.label,
          url: source.url,
        })),
      );
    }
  });

  it("files each comparison as an article about both products, citing the competitor's pages", () => {
    for (const competitor of COMPETITORS) {
      const page = comparePage(competitor);
      const data = compareJsonLd(competitor, page, BASE);
      expect(data, competitor.name).toMatchObject({
        "@type": "Article",
        headline: `${BRAND.name} vs ${competitor.name}`,
        dateModified: competitor.checked,
        author: publisher,
        about: [
          { "@type": "WebApplication", "@id": `${BASE}/#software`, name: BRAND.name },
          { "@type": "SoftwareApplication", name: competitor.name, url: competitor.site },
        ],
      });
      expect((data.citation as { url: string }[]).map((source) => source.url)).toEqual(
        competitor.sources.map((source) => source.url),
      );
    }
  });

  it("claims no rating, review or date the page doesn't show", () => {
    const data = compareJsonLd(COMPETITORS[0]!, comparePage(COMPETITORS[0]!), BASE);
    for (const key of ["aggregateRating", "review", "datePublished"]) {
      expect(data).not.toHaveProperty(key);
    }
  });
});

describe("breadcrumbJsonLd", () => {
  it("numbers each step from 1 with its absolute URL", () => {
    expect(
      breadcrumbJsonLd(
        [
          { name: "Home", path: "/" },
          { name: "ATS guides", path: "/ats" },
        ],
        BASE,
      ),
    ).toEqual({
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: BASE },
        { "@type": "ListItem", position: 2, name: "ATS guides", item: `${BASE}/ats` },
      ],
    });
  });
});

describe("llms.txt", () => {
  const text = llmsTxt(BASE);
  const links = [...text.matchAll(/\]\((https?:[^)]+)\)/g)].map((match) => match[1]);

  it("follows the llms.txt shape: a title, a quoted summary, then sections of links", () => {
    const lines = text.split("\n");
    expect(lines[0]).toBe(`# ${BRAND.name}`);
    expect(lines[2]).toMatch(/^> /);
    expect(text).toMatch(/^## Main pages$/m);
    expect(text).toMatch(/^## Optional$/m);
    expect(text.indexOf("## Optional")).toBeGreaterThan(text.indexOf("## Comparisons"));
  });

  it("links every indexed guide and comparison, on the site's own origin", () => {
    for (const page of seoPages()) expect(links).toContain(`${BASE}${page.path}`);
    expect(links).toContain(BASE);
    expect(links).toContain(`${BASE}/pricing`);
    for (const link of links) expect(link?.startsWith(BASE)).toBe(true);
  });

  it("points to the full text file", () => {
    expect(links).toContain(`${BASE}${SEO_PATHS.llmsFull}`);
  });

  it("says plainly what Otto won't do", () => {
    expect(text).toMatch(/match score out of 100 and shows every point/);
    expect(text).toMatch(/doesn't charge to download a PDF/);
    expect(text).toMatch(/never sends an application/);
  });

  it("lists the free tools, Otto for Chrome and Otto Jobs after the main pages", () => {
    const order = [
      "## Main pages",
      "## Free tools (no account)",
      "## Otto for Chrome",
      "## Otto Jobs MCP",
      "## Resume examples",
    ].map((heading) => text.indexOf(`\n${heading}\n`));
    expect(order.every((at) => at > 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
    expect(links).toContain(`${BASE}${SEO_PATHS.freeTools}`);
    expect(links).toContain(`${BASE}${SEO_PATHS.jobMatch}`);
    expect(links).toContain(`${BASE}${BOARD_PATHS.extension}`);
    expect(links).toContain(`${BASE}/free-tools#mcp`);
  });

  it("says which parts of Otto for Chrome are Pro, that it never presses Submit, and where to get it", () => {
    const chrome = text.slice(text.indexOf("## Otto for Chrome"), text.indexOf("## Otto Jobs MCP"));
    expect(chrome).toMatch(/Fill with Otto and Draft with Otto come with Pro\b/);
    expect(chrome).toContain("Otto never presses Submit.");
    expect(chrome).toContain("Needs a free Otto Sensei account.");
    if (CHROME_STORE_URL) expect(chrome).toContain(CHROME_STORE_URL);
  });

  it("gives the connector's www address and how Claude and ChatGPT add it", () => {
    const mcp = text.slice(text.indexOf("## Otto Jobs MCP"), text.indexOf("## Resume examples"));
    const url = `${BASE}${OTTO_JOBS_MCP_PATH}`;
    expect(url).toBe("https://www.ottosensei.com/api/mcp");
    expect(mcp).toContain(`Server URL: ${url}`);
    expect(mcp).toContain("Add custom connector");
    expect(mcp).toContain("Add custom MCP server");
    expect(mcp).toContain(claudeCodeCommand(url));
    expect(mcp).toMatch(/never shows job descriptions/);
  });
});

describe("free tools hub", () => {
  const NEW_ROUTES = [
    "/free-tools",
    "/resume-checker",
    "/resume-bullet-checker",
    "/does-my-resume-sound-like-ai",
    "/salary-to-hourly-calculator",
    "/resignation-letter-generator",
    "/two-weeks-notice-letter",
    "/notice-period-calculator",
    "/interview-thank-you-email",
    "/is-this-job-a-scam",
    "/job-post-checker",
    "/hiring-signals",
  ];

  it("registers every new public route, each with its own page entry", () => {
    expect(Object.values(SEO_PATHS)).toEqual(expect.arrayContaining(NEW_ROUTES));
    expect(HUB_PAGES.map((page) => page.path).sort()).toEqual([...NEW_ROUTES].sort());
    for (const page of HUB_PAGES) expect(page.lastModified, page.path).toBe(FREE_TOOLS_UPDATED);
  });

  it("lists a page in the sitemap and llms.txt only once src/i18n/pages.ts serves it", () => {
    const paths = seoPages().map((page) => page.path);
    const text = llmsTxt(BASE);
    expect(isServed(FREE_TOOLS_PAGE)).toBe(true);
    for (const page of HUB_PAGES) {
      expect(isServed(page), page.path).toBe(pageKey(page.path) !== null);
      expect(paths.includes(page.path), page.path).toBe(isServed(page));
      expect(text.includes(`(${BASE}${page.path})`), page.path).toBe(isServed(page));
    }
  });

  it("lists every tool once, in order, with only the GitHub portfolio marked Pro", () => {
    const all = servedHubTools(() => true);
    expect(all).toEqual(HUB_TOOLS);
    expect(new Set(all.map((tool) => tool.page.path)).size).toBe(all.length);
    expect(all.map((tool) => tool.id)).toEqual([
      "resumeChecker",
      "bulletChecker",
      "aiResumeCheck",
      "jobMatch",
      "resumeTemplates",
      "resumeExamples",
      "salaryCalculator",
      "resignationLetter",
      "twoWeeksNotice",
      "noticePeriod",
      "interviewEmail",
      "scamCheck",
      "jobPostChecker",
      "hiringSignals",
    ]);
    expect(all.filter((tool) => tool.pro)).toEqual([]);
    for (const tool of servedHubTools()) expect(isServed(tool.page), tool.id).toBe(true);
  });

  it("serves a route exactly when it has a page, so a sibling's route can't drop out of the hub", () => {
    // A lean page (src/lean/paths.ts) is served from a file scripts/site-build/lean-build.ts writes instead.
    const routeFile = (path: string) =>
      isLeanPath(path) ||
      existsSync(join(process.cwd(), "src/app/[lang]/(marketing)", path, "page.tsx"));
    for (const path of Object.values(SEO_PATHS)) {
      if (routeFile(path))
        expect(pageKey(path), `${path} needs a PAGE_NAMESPACES entry`).not.toBeNull();
    }
    for (const page of HUB_PAGES) expect(isServed(page), page.path).toBe(routeFile(page.path));
  });

  it("names the resume and bullet checkers only once both are served", () => {
    const t = englishMessages().freeTools;
    const full = { description: t.meta.description, intro: t.intro };
    const base = { description: t.meta.baseDescription, intro: t.baseIntro };
    expect(freeToolsCopy(t, () => true)).toEqual(full);
    expect(freeToolsCopy(t, (page) => page !== RESUME_CHECKER_PAGE)).toEqual(base);
    expect(freeToolsCopy(t, (page) => page !== BULLET_CHECKER_PAGE)).toEqual(base);
    expect(FREE_TOOLS_PAGE.description).toBe(freeToolsCopy(t).description);
    expect(`${base.description} ${base.intro}`).not.toMatch(/check your resume|its lines/i);
    for (const page of [JOB_MATCH_PAGE, RESUME_TEMPLATES_PAGE, RESUME_EXAMPLES_PAGE]) {
      expect(isServed(page), page.path).toBe(true);
    }
    const { min, max } = SEO_LIMITS.description;
    for (const { description } of [full, base]) {
      expect(description.length, description).toBeGreaterThanOrEqual(min);
      expect(description.length, description).toBeLessThanOrEqual(max);
    }
    expect(t.faq.account.answer).not.toMatch(/github/i);
  });

  it("promises nothing and scores nothing", () => {
    const copy = HUB_PAGES.flatMap((page) => [page.title, page.description]).join("\n");
    expect(copy).not.toMatch(PROMISES);
    expect(copy).not.toMatch(/ats score|\bscore\b|\d+\s*%/i);
  });
});
