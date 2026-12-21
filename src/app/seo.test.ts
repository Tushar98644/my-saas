import { existsSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { resolveRobots } from "next/dist/build/webpack/loaders/metadata/resolve-route-data";
import { getPathMatch } from "next/dist/shared/lib/router/utils/path-match";
import { describe, expect, it } from "vitest";
import { LEGAL_LAST_UPDATED, PRIVACY_LAST_UPDATED, ROUTES } from "@/components/site/routes";
import { DEFAULT_LOCALE, ENABLED_LOCALES, localeSegment } from "@/i18n/config";
import {
  monthlyAmountsFor,
  PAY_AMOUNTS,
  payAmountPath,
  payAmountsFor,
} from "@/features/salaries/lib/amounts";
import { ATS_GUIDES, INDEXED_ATS_GUIDES, isIndexed } from "@/content/ats";
import { BLOG_ARTICLES, blogArticlesIn, latestBlogUpdate } from "@/content/blog";
import { COMPETITORS } from "@/content/compare";
import { ROLE_EXAMPLES } from "@/content/examples";
import { IN_CHECKED, IN_LABOUR_CHECKED } from "@/features/salaries/lib/in-copy";
import { FREE_TOOL_PAGES, inHandPages, isServed } from "@/content/pages";
import {
  FREE_TOOLS_UPDATED,
  PRODUCT_PAGES_UPDATED,
  SEO_PAGES_UPDATED,
  SEO_PATHS,
  STUDENTS_PAGE_UPDATED,
  ABOUT_PAGE_UPDATED,
} from "@/content/paths";
import { AI_CRAWLERS, BLOCKED_CRAWLERS } from "@/lib/seo/crawlers";
import { absoluteUrl } from "@/lib/seo/urls";
import nextConfig from "../../next.config";
import { isLeanPath } from "@/lean/paths";
import { GET as getFullText } from "./llms-full.txt/route";
import { GET } from "./llms.txt/route";
import robots from "./robots";
import sitemap from "./sitemap";

const pathOf = (url: string) => new URL(url).pathname;

const ATS_SYSTEMS = [
  "greenhouse",
  "lever",
  "ashby",
  "workday",
  "icims",
  "taleo",
  "successfactors",
  "smartrecruiters",
  "workable",
  "bamboohr",
  "jobvite",
  "recruitee",
  "teamtailor",
];
// Guides with one sourced note: served, but kept out of search until they have more.
const THIN_GUIDES = ATS_GUIDES.filter((guide) => !isIndexed(guide)).map(
  (guide) => `/ats/${guide.id}`,
);
const COMPARISONS = [
  "jobscan",
  "rezi",
  "kickresume",
  "resume-io",
  "enhancv",
  "novoresume",
  "zety",
  "teal",
  "canva",
  "simplify",
  "huntr",
  "jobright",
  "lazyapply",
  "careerflow",
  "flowcv",
  "reactive-resume",
];
const EXAMPLES = [
  "software-engineer",
  "new-grad",
  "data-analyst",
  "frontend-developer",
  "backend-developer",
  "data-scientist",
  "product-manager",
  "ui-ux-designer",
  "digital-marketing",
  "business-development",
  "hr",
  "customer-support",
  "data-engineer",
  "devops-engineer",
  "qa-engineer",
  "account-executive",
  "marketing-manager",
  "graphic-designer",
  "project-manager",
  "business-analyst",
  "financial-analyst",
  "accountant",
  "operations-manager",
  "administrative-assistant",
  "registered-nurse",
  "teacher",
  "cashier",
  "retail-sales-associate",
  "receptionist",
  "medical-assistant",
  "cna",
  "warehouse-worker",
  "server",
  "sales-representative",
  "store-manager",
  "executive-assistant",
  "electrician",
  "mechanical-engineer",
  "civil-engineer",
  "it-support",
  "pharmacy-technician",
  "truck-driver",
  "security-guard",
  "caregiver",
  "barista",
  "bartender",
  "line-cook",
  "paralegal",
  "social-worker",
  "dental-assistant",
];
const TOOLS = ["/job-application-tracker"];
// The salary amounts read alike in every language, so only their English pages are listed.
const AMOUNTS = PAY_AMOUNTS.map((item) => payAmountPath(item.slug));
const under = (paths: readonly string[], prefix: string, name: string) =>
  paths.filter((path) => path.startsWith(`${prefix}/${name}`));
// The hub, and each tool page another branch builds once src/i18n/pages.ts serves it.
const FREE_TOOLS = [
  "/free-tools",
  ...FREE_TOOL_PAGES.filter(isServed).map((page) => page.path),
  ...PAY_AMOUNTS.map((item) => payAmountPath(item.slug)),
];
// Every language lists the blog's index and articles only where they are translated (docs/blog-translation.md).
const BLOG = ["/blog", ...BLOG_ARTICLES.map((article) => `/blog/${article.slug}`)];
const BLOG_IN = new Map<string, readonly string[]>(
  await Promise.all(
    (["es", "pt-BR", "fr", "de"] as const).map(async (locale) => {
      const translated = new Set((await blogArticlesIn(locale)).map((article) => article.slug));
      const paths = translated.size
        ? BLOG.filter((path) => path === "/blog" || translated.has(path.slice("/blog/".length)))
        : [];
      return [`/${localeSegment(locale)}`, paths] as const;
    }),
  ),
);
const GUIDES = [
  "/resume-builder",
  ...TOOLS,
  ...FREE_TOOLS,
  "/students",
  "/about",
  "/resume-examples",
  ...EXAMPLES.map((slug) => `/resume-examples/${slug}`),
  "/resume-templates",
  "/ats",
  ...ATS_SYSTEMS.map((id) => `/ats/${id}`),
  "/compare",
  ...COMPARISONS.map((slug) => `/compare/${slug}`),
  ...BLOG,
];
const LEGAL = ["/privacy", "/terms", "/refunds", "/acceptable-use"];
// The job board's pages beside the home page; Companies is in the companies sitemap.
const BOARD = ["/map", "/salaries", "/chrome-extension"];
const PRODUCT = ["/", ...BOARD, "/pricing", "/job-match", "/resume-builder", ...TOOLS];
const APP = fileURLToPath(new URL(".", import.meta.url));

// The lean pages' templates (src/lean/pages), by the section they fill: its hub, and a page under it.
const LEAN_TEMPLATES: Record<string, [hub: string, page: string]> = {
  "salary-to-hourly-calculator": ["salary-hub", "salary-amount"],
  "resume-examples": ["resume-examples", "resume-examples"],
  blog: ["blog", "blog"],
  compare: ["compare", "compare"],
  ats: ["ats", "ats"],
  "hiring-signals": ["hiring-signals", "hiring-signals"],
};

// The page file Next serves for a path, dynamic segments included.
function pageFileFor(path: string): string | undefined {
  const parts = path.split("/").filter(Boolean);
  const candidates = [
    join(APP, "[lang]", "(site)", ...parts, "page.tsx"),
    join(APP, "[lang]", "(marketing)", ...parts, "page.tsx"),
    join(APP, "[lang]", "(marketing)", ...parts.slice(0, -1), "[system]", "page.tsx"),
    join(APP, "[lang]", "(marketing)", ...parts.slice(0, -1), "[competitor]", "page.tsx"),
    join(APP, "[lang]", "(marketing)", ...parts.slice(0, -1), "[role]", "page.tsx"),
    join(APP, "[lang]", "(marketing)", ...parts.slice(0, -1), "[slug]", "page.tsx"),
  ];
  const lean = LEAN_TEMPLATES[parts[0] ?? ""];
  if (lean && isLeanPath(path)) {
    candidates.push(join(APP, "..", "lean", "pages", `${lean[parts.length > 1 ? 1 : 0]}.tsx`));
  }
  return candidates.find((file) => existsSync(file));
}

const SITEMAP = await sitemap();
const TRANSLATED = /^\/(es|pt-br|fr|de)(\/|$)/;

describe("sitemap", () => {
  // India's in-hand salary pages: English alone (Indian searches are English), no other language's twin.
  const IN_HAND = new Set(inHandPages().map((page) => page.path));
  const entries = SITEMAP.filter(
    (entry) => !TRANSLATED.test(pathOf(entry.url)) && !IN_HAND.has(pathOf(entry.url)),
  );

  it("lists India's in-hand salary pages in English alone, dated the day their rules were checked", () => {
    expect(IN_HAND.size).toBeGreaterThan(30);
    for (const page of inHandPages()) {
      const entry = SITEMAP.find((item) => pathOf(item.url) === page.path);
      expect(entry, page.path).toBeDefined();
      expect(entry?.alternates, page.path).toBeUndefined();
      expect(entry?.lastModified, page.path).toBe(page.lastModified);
    }
    // The in-hand pages on the day their tax rules were checked, the gratuity, hike and leave calculators on theirs.
    expect(inHandPages().filter((page) => page.lastModified === IN_CHECKED).length).toBeGreaterThan(
      30,
    );
    expect(
      inHandPages()
        .filter((page) => page.lastModified === IN_LABOUR_CHECKED)
        .map((page) => page.path.split("/").pop()),
    ).toEqual(["gratuity-calculator", "salary-hike-calculator", "leave-encashment-calculator"]);
  });

  it("lists the indexable public pages, written as their canonical tags write them", () => {
    expect(entries.map((entry) => entry.url)).toEqual(
      ["/", "/pricing", ...BOARD, "/job-match", ...GUIDES, ...LEGAL].map((path) =>
        absoluteUrl(path),
      ),
    );
  });

  it("lists each page once, and every guide and comparison has a page to serve it", () => {
    const paths = entries.map((entry) => pathOf(entry.url));
    expect(new Set(paths).size).toBe(paths.length);
    for (const path of ["/", "/pricing", ...BOARD, ...GUIDES, ...THIN_GUIDES]) {
      expect(pageFileFor(path), path).toBeDefined();
    }
  });

  it("leaves out the guides kept out of search", () => {
    const paths = entries.map((entry) => pathOf(entry.url));
    for (const path of THIN_GUIDES) expect(paths).not.toContain(path);
  });

  it("leaves out noindex pages: the studio, sign-in and the signed-in app", () => {
    const paths = entries.map((entry) => pathOf(entry.url));
    for (const path of ["/studio", "/login", "/account", "/dashboard", "/reminder"]) {
      expect(paths).not.toContain(path);
    }
  });

  it("lists each translated page with every language it's in, English as x-default", () => {
    const languages = (path: string) =>
      SITEMAP.find((entry) => pathOf(entry.url) === path)?.alternates?.languages;
    const pricing = {
      en: absoluteUrl("/pricing"),
      es: absoluteUrl("/es/pricing"),
      "pt-BR": absoluteUrl("/pt-br/pricing"),
      fr: absoluteUrl("/fr/pricing"),
      de: absoluteUrl("/de/pricing"),
      "x-default": absoluteUrl("/pricing"),
    };
    expect(languages("/pricing")).toEqual(pricing);
    expect(languages("/es/pricing")).toEqual(pricing);
    expect(languages("/de")).toMatchObject({ en: absoluteUrl("/"), de: absoluteUrl("/de") });
    const translated = SITEMAP.map((entry) => pathOf(entry.url)).filter((path) =>
      TRANSLATED.test(path),
    );
    for (const prefix of ["/es", "/pt-br", "/fr", "/de"]) {
      expect(translated).toContain(`${prefix}/privacy`);
      expect(translated).toContain(`${prefix}/job-match`);
    }
  });

  it("lists every indexable page once in each language, the guides (P5) included, and never sign-in", () => {
    const paths = SITEMAP.map((entry) => pathOf(entry.url));
    expect(new Set(paths).size).toBe(paths.length);
    // Pages in one language alone: the monthly salaries, Brazil's 42-hour week guide, net pay calculator and five
    // labour calculators, and
    // Spain's and Mexico's net pay calculators and Mexico's finiquito and aguinaldo calculators in Spanish.
    const ownLanguage = new Map(
      (["es", "pt-BR", "fr", "de"] as const).map((locale) => [
        `/${localeSegment(locale)}`,
        monthlyAmountsFor(locale).length + (locale === "pt-BR" ? 7 : locale === "es" ? 4 : 0),
      ]),
    );
    // The English amounts a language has no page for (src/features/salaries/lib/kept-amounts.ts).
    const without = new Map(
      (["es", "pt-BR", "fr", "de"] as const).map((locale) => [
        `/${localeSegment(locale)}`,
        PAY_AMOUNTS.length - payAmountsFor(locale).length + monthlyAmountsFor(locale).length,
      ]),
    );
    for (const prefix of ["/es", "/pt-br", "/fr", "/de"]) {
      const own = paths.filter((path) => path === prefix || path.startsWith(`${prefix}/`));
      const alone = ownLanguage.get(prefix) ?? 0;
      // The blog only where its articles are translated: the index and each translated article.
      const blog = BLOG_IN.get(prefix) ?? [];
      expect(own, prefix).toHaveLength(
        entries.length - BLOG.length + blog.length + alone - (without.get(prefix) ?? 0),
      );
      expect(
        own.filter((path) => path.includes("/blog")),
        prefix,
      ).toEqual(blog.map((path) => `${prefix}${path}`));
      expect(own, prefix).toContain(`${prefix}/salary-to-hourly-calculator`);
      expect(under(own, prefix, "salary-to-hourly-calculator/"), prefix).toHaveLength(
        AMOUNTS.length + alone - (without.get(prefix) ?? 0),
      );
      const area = (name: string) => own.filter((path) => path.startsWith(`${prefix}/${name}`));
      expect(area("compare/"), prefix).toHaveLength(COMPARISONS.length);
      expect(area("compare"), prefix).toHaveLength(COMPARISONS.length + 1);
      expect(area("resume-examples/"), prefix).toHaveLength(ROLE_EXAMPLES.length);
      expect(area("ats/"), prefix).toHaveLength(INDEXED_ATS_GUIDES.length);
      expect(area("resume-templates"), prefix).toHaveLength(1);
      expect(own).not.toContain(`${prefix}/login`);
    }
    expect(SITEMAP).toHaveLength(
      entries.length * 5 -
        BLOG.length * 4 +
        [...BLOG_IN.values()].reduce((sum, paths) => sum + paths.length, 0) +
        [...ownLanguage.values()].reduce((a, b) => a + b) -
        [...without.values()].reduce((a, b) => a + b) +
        IN_HAND.size,
    );
    const month = SITEMAP.find(
      (entry) => pathOf(entry.url) === "/pt-br/salary-to-hourly-calculator/1621-a-month",
    );
    expect(month).toBeDefined();
    expect(month?.alternates).toBeUndefined();
    expect(paths).toContain("/pt-br/salary-to-hourly-calculator/jornada-42-horas");
    expect(paths).toContain("/pt-br/salary-to-hourly-calculator/calculadora-salario-liquido");
    expect(paths).toContain("/pt-br/salary-to-hourly-calculator/calculadora-rescisao");
    expect(paths).toContain("/pt-br/salary-to-hourly-calculator/calculadora-decimo-terceiro");
    expect(paths).toContain("/es/salary-to-hourly-calculator/calculadora-sueldo-neto");
    expect(paths).toContain("/es/salary-to-hourly-calculator/calculadora-sueldo-neto-mexico");
    expect(paths).toContain("/es/salary-to-hourly-calculator/calculadora-finiquito-mexico");
    expect(paths).toContain("/es/salary-to-hourly-calculator/calculadora-aguinaldo-mexico");
    expect(paths).not.toContain("/pt-br/salary-to-hourly-calculator/calculadora-sueldo-neto");
    expect(paths).not.toContain("/salary-to-hourly-calculator/3000-a-month");
    const amount = AMOUNTS[0] ?? "";
    expect(
      SITEMAP.find((entry) => pathOf(entry.url) === amount)?.alternates?.languages,
    ).toMatchObject({ "pt-BR": absoluteUrl(`/pt-br${amount}`), "x-default": absoluteUrl(amount) });
    for (const slug of COMPARISONS) {
      expect(
        SITEMAP.find((entry) => pathOf(entry.url) === `/es/compare/${slug}`)?.alternates?.languages,
      ).toMatchObject({
        en: absoluteUrl(`/compare/${slug}`),
        es: absoluteUrl(`/es/compare/${slug}`),
        "x-default": absoluteUrl(`/compare/${slug}`),
      });
    }
  });

  it("dates every page with the day its content last changed", () => {
    for (const entry of entries) {
      const path = pathOf(entry.url);
      const example = ROLE_EXAMPLES.find((item) => path === `/resume-examples/${item.slug}`);
      const competitor = COMPETITORS.find((item) => path === `/compare/${item.slug}`);
      const article = BLOG_ARTICLES.find((item) => path === `/blog/${item.slug}`);
      const day = LEGAL.includes(path)
        ? path === ROUTES.privacy
          ? PRIVACY_LAST_UPDATED
          : LEGAL_LAST_UPDATED
        : PRODUCT.includes(path)
          ? PRODUCT_PAGES_UPDATED
          : FREE_TOOLS.includes(path)
            ? FREE_TOOLS_UPDATED
            : path === SEO_PATHS.students || path === SEO_PATHS.about
              ? {
                  [SEO_PATHS.students]: STUDENTS_PAGE_UPDATED,
                  [SEO_PATHS.about]: ABOUT_PAGE_UPDATED,
                }[path]
              : example
                ? example.updated
                : competitor
                  ? competitor.checked
                  : article
                    ? article.updated
                    : path === "/blog"
                      ? latestBlogUpdate()
                      : path === "/resume-examples"
                        ? ROLE_EXAMPLES.map((item) => item.updated)
                            .sort()
                            .at(-1)
                        : path === "/compare"
                          ? COMPETITORS.map((item) => item.checked)
                              .sort()
                              .at(-1)
                          : SEO_PAGES_UPDATED;
      expect(entry.lastModified, path).toBe(day);
      expect(String(entry.lastModified), path).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });
});

describe("llms.txt", () => {
  it("serves the site summary as plain text, linking the sitemap's guides", async () => {
    const response = await GET();
    expect(response.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    const text = await response.text();
    expect(text.startsWith("# Otto Sensei\n")).toBe(true);
    for (const path of GUIDES) expect(text).toContain(`(${absoluteUrl(path)})`);
    for (const path of THIN_GUIDES) expect(text).not.toContain(`(${absoluteUrl(path)})`);
    expect(text).toContain(`(${absoluteUrl("/llms-full.txt")})`);
  });
});

describe("llms-full.txt", () => {
  it("serves the full text as plain text, with every indexed guide and comparison page", async () => {
    const response = getFullText();
    expect(response.headers.get("content-type")).toBe("text/plain; charset=utf-8");
    const text = await response.text();
    expect(text.startsWith("# Otto Sensei: full text\n")).toBe(true);
    for (const path of GUIDES) expect(text).toContain(`Page: ${absoluteUrl(path)}\n`);
    for (const path of THIN_GUIDES) expect(text).not.toContain(absoluteUrl(path));
  });
});

describe("robots", () => {
  const result = robots();
  const rules = result.rules as {
    userAgent: string | string[];
    allow?: string;
    disallow: string | string[];
    crawlDelay?: number;
  }[];
  const KEPT_OUT = ["/api/", "/dashboard", "/account"];
  const BLOCKED = [
    "AhrefsBot",
    "SemrushBot",
    "MJ12bot",
    "DotBot",
    "DataForSeoBot",
    "BLEXBot",
    "Barkrowler",
    "SerpstatBot",
    "AwarioBot",
    "ClaudeBot",
    "anthropic-ai",
    "GPTBot",
    "CCBot",
    "ShapBot",
    "meta-externalagent",
    "FacebookBot",
    "Bytespider",
    "Amazonbot",
    "cohere-ai",
    "Diffbot",
    "Timpibot",
    "ImagesiftBot",
    "omgili",
  ];
  // Search engines, AI search bots and link previews: they bring the visitors.
  const WELCOME = [
    "Googlebot",
    "Bingbot",
    "Applebot",
    "DuckDuckBot",
    "YandexBot",
    "PetalBot",
    "OAI-SearchBot",
    "ChatGPT-User",
    "Claude-SearchBot",
    "Claude-User",
    "PerplexityBot",
    "Perplexity-User",
    "facebookexternalhit",
    "meta-externalfetcher",
    "LinkedInBot",
    "Twitterbot",
    "Slackbot",
    "WhatsApp",
    "Discordbot",
    "TelegramBot",
  ];

  // The served robots.txt, read the way crawlers read it: a bot follows the one group that names
  // it (letter case aside), else the "*" group.
  const groups = resolveRobots(result)
    .split("\n\n")
    .filter((group) => group.startsWith("User-Agent:"))
    .map((group) => {
      const lines = group.split("\n").filter(Boolean);
      const agents = lines
        .filter((line) => line.startsWith("User-Agent: "))
        .map((line) => line.slice("User-Agent: ".length).toLowerCase());
      return { agents, lines: lines.filter((line) => !line.startsWith("User-Agent: ")) };
    });
  const groupFor = (bot: string) =>
    (groups.find((group) => group.agents.includes(bot.toLowerCase())) ??
      groups.find((group) => group.agents.includes("*")))!.lines;
  const OPEN_LINES = ["Allow: /", ...KEPT_OUT.map((path) => `Disallow: ${path}`)];

  it("allows crawling but keeps out the API and the signed-in pages", () => {
    expect(rules[0]).toEqual({ userAgent: "*", allow: "/", disallow: KEPT_OUT });
  });

  it("names the main AI search crawlers, with the same rules as everyone else", () => {
    for (const bot of [
      "OAI-SearchBot",
      "ChatGPT-User",
      "Claude-SearchBot",
      "PerplexityBot",
      "Google-Extended",
      "Applebot-Extended",
    ]) {
      expect(AI_CRAWLERS).toContain(bot);
    }
    expect(AI_CRAWLERS).not.toContain("GPTBot");
    expect(AI_CRAWLERS).not.toContain("ClaudeBot");
    expect(rules[1]).toEqual({ userAgent: [...AI_CRAWLERS], allow: "/", disallow: KEPT_OUT });
    expect(rules).toHaveLength(3);
  });

  it("blocks link-index bots and AI training crawlers from every page", () => {
    expect([...BLOCKED_CRAWLERS]).toEqual(BLOCKED);
    expect(rules[2]).toEqual({ userAgent: BLOCKED, disallow: "/" });
    for (const bot of BLOCKED) expect(groupFor(bot), bot).toEqual(["Disallow: /"]);
  });

  it("names each crawler in one group only, letter case aside, since crawlers read groups differently", () => {
    const named = groups.flatMap((group) => group.agents);
    expect(new Set(named).size).toBe(named.length);
    for (const bot of BLOCKED) {
      expect(
        named.filter((agent) => agent === bot.toLowerCase()),
        bot,
      ).toHaveLength(1);
    }
  });

  it("never blocks or slows the search engines, the AI search bots or link previews", () => {
    for (const bot of WELCOME) expect(groupFor(bot), bot).toEqual(OPEN_LINES);
    expect(rules.some((rule) => "crawlDelay" in rule)).toBe(false);
  });

  it("points crawlers at every sitemap: the site's pages, then the job and company pages", () => {
    expect(result.sitemap).toEqual([
      absoluteUrl("/sitemap.xml"),
      absoluteUrl("/sitemaps/startup-jobs.xml"),
      absoluteUrl("/sitemaps/companies.xml"),
      absoluteUrl("/sitemaps/jobs.xml"),
    ]);
  });

  it("keeps every page a sitemap lists open to the crawlers that aren't blocked", async () => {
    const blockedGroup = rules[2];
    const kept = rules.filter((rule) => rule !== blockedGroup).flatMap((rule) => rule.disallow);
    const listed = [
      ...(await sitemap()).map((entry) => pathOf(entry.url)),
      "/llms.txt",
      "/llms-full.txt",
      ...(result.sitemap as string[]).map(pathOf),
    ];
    for (const path of listed) {
      for (const prefix of kept) expect(path.startsWith(prefix)).toBe(false);
    }
  });
});

describe("redirects", () => {
  it("sends the old fresher example to the new grad one in every language, in one hop", async () => {
    const rules = (await nextConfig.redirects?.()) ?? [];
    // Enough of Next's path syntax for these rules: a named group like :lang(es|de).
    const follow = (path: string) => {
      for (const rule of rules) {
        const source = rule.source.replace(/:(\w+)\(([^)]+)\)/g, "(?<$1>$2)");
        const match = new RegExp(`^${source}$`).exec(path);
        if (!match) continue;
        const to = rule.destination.replace(
          /:(\w+)/g,
          (_, key: string) => match.groups?.[key] ?? "",
        );
        return { to, permanent: rule.permanent };
      }
    };
    for (const locale of ENABLED_LOCALES) {
      const prefix = locale === DEFAULT_LOCALE ? "" : `/${localeSegment(locale)}`;
      expect(follow(`${prefix}/resume-examples/fresher`), locale).toEqual({
        to: `${prefix}/resume-examples/new-grad`,
        permanent: true,
      });
    }
    expect(follow("/en/resume-examples/fresher")).toEqual({
      to: "/resume-examples/new-grad",
      permanent: true,
    });
    const slugs = ROLE_EXAMPLES.map((example) => example.slug);
    expect(slugs).toContain("new-grad");
    expect(slugs).not.toContain("fresher");
  });
  it("sends the old public jobs pages to the startup jobs hub for good, in every language", async () => {
    const rules = (await nextConfig.redirects?.()) ?? [];
    const follow = (path: string) => {
      for (const rule of rules) {
        const params = getPathMatch(rule.source, { strict: true })(path);
        if (!params) continue;
        const to = rule.destination.replace(/:(\w+)\*?/g, (_, key: string) => String(params[key]));
        return { to, permanent: rule.permanent };
      }
    };
    for (const path of ["/jobs", "/jobs/abc", "/en/jobs"]) {
      expect(follow(path), path).toEqual({ to: "/startup-jobs", permanent: true });
    }
    expect(follow("/es/jobs/abc")).toEqual({ to: "/es/startup-jobs", permanent: true });
    expect(follow("/startup-jobs")).toBeUndefined();
  });
  it("sends removed features' old links to the dashboard or home page, 307, in every language", async () => {
    const rules = (await nextConfig.redirects?.()) ?? [];
    const follow = (path: string) => {
      for (const rule of rules) {
        const params = getPathMatch(rule.source, { strict: true })(path);
        if (!params) continue;
        const to = rule.destination.replace(/:(\w+)/g, (_, key: string) => String(params[key]));
        return { to, permanent: rule.permanent };
      }
    };
    const app = [
      "/dashboard/career-log",
      "/dashboard/career-log/check-in",
      "/dashboard/interview",
      "/dashboard/interview/abc",
      "/dashboard/letters",
      "/dashboard/portfolio",
      "/dashboard/formats",
      "/dashboard/applications/abc/prep",
    ];
    for (const path of app) {
      expect(follow(path), path).toEqual({ to: "/dashboard", permanent: false });
      expect(follow(`/es${path}`), path).toEqual({ to: "/dashboard", permanent: false });
    }
    expect(follow("/dashboard/applications/abc")).toBeUndefined();
    for (const path of ["/interview-prep", "/github-portfolio", "/portfolio-website-builder"]) {
      for (const locale of ENABLED_LOCALES) {
        const prefix = locale === DEFAULT_LOCALE ? "" : `/${localeSegment(locale)}`;
        expect(follow(`${prefix}${path}`), `${locale} ${path}`).toEqual({
          to: prefix || "/",
          permanent: false,
        });
      }
    }
    expect(follow("/p/maya")).toEqual({ to: "/", permanent: false });
  });
});
