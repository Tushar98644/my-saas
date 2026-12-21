import { describe, expect, it } from "vitest";
import { z } from "zod";
import { fullTitle, pageMetadata } from "@/components/site/page-metadata";
import { BRAND } from "@/config/brand";
import { PLANS } from "@/config/plans";
import type { Locale } from "@/i18n/config";
import { pageKey } from "@/i18n/pages";
import { isPublished } from "@/i18n/publish";
import { SEO_LIMITS } from "@/lib/seo/limits";
import { blogArticleJsonLd } from "../json-ld";
import { BLOG_INDEX_PAGE, blogArticlePage, seoPages } from "../pages";
import { BLOG_FEED_PATH, SEO_PATHS, blogPath } from "../paths";
import {
  BLOG_ARTICLES,
  BLOG_AUTHOR,
  type BlogArticle,
  articleWords,
  blockLines,
  blogArticle,
  blogArticlesIn,
  latestBlogUpdate,
  readingMinutes,
  relatedArticles,
  topText,
  wordCount,
} from ".";
import { inlineLinks, inlineParts, inlineText } from "./inline";
import { blogRss, escapeXml, rssDate } from "./rss";
import { BLOG_TOOLS, type BlogToolId, toolPlan } from "./tools";
import { BLOG_TRANSLATIONS, blogSlugOf, hasBlogIn } from "./translations";

const BASE = "https://www.ottosensei.com";
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const LOCAL_ONLY =
  /₹|\blakh|\bcrore|\bfresher|mumbai|delhi|bengaluru|bangalore|chennai|hyderabad|pune|kolkata|diwali|\bCTC\b|naukri/i;
const PROMISES =
  /you will (?:pass|get)|beat the ats|ats[- ]proof|100% ats|guaranteed?|land (?:the|a) job/i;
// Numbers about people in general need a source the page shows; these articles cite none.
const STATISTICS =
  /\d+(?:\.\d+)?\s?%|\bper ?cent\b|\bstudies (?:show|find|found)\b|\bresearch (?:shows|finds|found)\b|\bsurveys? (?:show|found)\b|\b\d+ (?:in|out of) \d+\b/i;

// Every inline string an article holds, for the copy rules and the link checks.
function inlines(article: BlogArticle): string[] {
  const { top } = article;
  return [
    article.lead,
    ...(top ? [top.intro] : []),
    ...article.sections.flatMap((section) =>
      section.blocks.flatMap((block) => {
        if (block.type === "p" || block.type === "note") return [block.text];
        if (block.type === "ul" || block.type === "ol") return [...block.items];
        if (block.type === "table") return block.rows.flat();
        if (block.type === "example") return [block.why];
        return block.text ? [block.text] : [];
      }),
    ),
    ...article.faq.map((item) => item.answer),
  ];
}

// The files' shape (types.ts), which the type checker can't hold a text file to.
const text = z.string().min(1);
const tool = z.enum(Object.keys(BLOG_TOOLS) as [BlogToolId, ...BlogToolId[]]);
const BlockSchema = z.discriminatedUnion("type", [
  z.strictObject({ type: z.literal("p"), text }),
  z.strictObject({ type: z.literal("note"), text }),
  z.strictObject({ type: z.literal("ul"), items: z.array(text).min(1) }),
  z.strictObject({ type: z.literal("ol"), items: z.array(text).min(1) }),
  z.strictObject({
    type: z.literal("table"),
    caption: text,
    // The corner above a table's row names can be empty.
    head: z.array(z.string()).min(1),
    rows: z.array(z.array(z.string())).min(1),
  }),
  z.strictObject({ type: z.literal("example"), title: text, context: text, text, why: text }),
  z.strictObject({ type: z.literal("tool"), tool, text: text.optional() }),
]);
const TopSchema = z.discriminatedUnion("kind", [
  z.strictObject({
    kind: z.literal("template"),
    title: text,
    intro: text,
    parts: z.array(z.strictObject({ label: text, hint: text, text })).min(1),
  }),
  z.strictObject({ kind: z.literal("checklist"), title: text, intro: text, items: z.array(text) }),
  z.strictObject({ kind: z.literal("tool"), tool, title: text, intro: text }),
]);
const ArticleSchema = z.strictObject({
  ...{ slug: text, title: text, crumb: text, description: text, topic: text, author: text },
  ...{ published: z.string().regex(DAY), updated: z.string().regex(DAY), lead: text },
  top: TopSchema.optional(),
  sections: z.array(z.strictObject({ id: text, title: text, blocks: z.array(BlockSchema).min(1) })),
  faq: z.array(z.strictObject({ question: text, answer: text })),
  tools: z.array(tool),
  related: z.array(text),
});

it.each(["en", "es", "pt-BR", "fr", "de"] as const)(
  "%s.json holds whole articles",
  async (locale) => {
    for (const article of await blogArticlesIn(locale))
      expect(ArticleSchema.safeParse(article).error?.issues ?? [], article.slug).toEqual([]);
  },
);

describe("blog content", () => {
  it("lists each article once, newest first, and finds it by its slug only", () => {
    const slugs = BLOG_ARTICLES.map((article) => article.slug);
    expect(slugs.length).toBeGreaterThan(0);
    expect(new Set(slugs).size).toBe(slugs.length);
    const days = BLOG_ARTICLES.map((article) => article.published);
    expect(days).toEqual([...days].sort().reverse());
    for (const article of BLOG_ARTICLES) {
      expect(article.slug).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(blogArticle(article.slug)).toBe(article);
    }
    expect(blogArticle("no-such-article")).toBeUndefined();
    expect(blogArticle("")).toBeUndefined();
  });

  it("dates each article with real calendar days, updated on or after published", () => {
    for (const article of BLOG_ARTICLES) {
      for (const day of [article.published, article.updated]) {
        expect(day, article.slug).toMatch(DAY);
        expect(new Date(`${day}T00:00:00Z`).toISOString().slice(0, 10), article.slug).toBe(day);
      }
      expect(article.updated >= article.published, article.slug).toBe(true);
    }
    expect(latestBlogUpdate()).toBe(
      BLOG_ARTICLES.map((article) => article.updated)
        .sort()
        .at(-1),
    );
  });

  it("holds every article to the same bar: byline, lead, top block, sections, questions and tools", () => {
    for (const article of BLOG_ARTICLES) {
      expect(article.author, article.slug).toBe(BLOG_AUTHOR);
      expect(article.lead.length, article.slug).toBeGreaterThan(60);
      expect(article.top, article.slug).toBeDefined();
      expect(article.sections.length, article.slug).toBeGreaterThanOrEqual(3);
      expect(article.faq.length, article.slug).toBeGreaterThanOrEqual(3);
      expect(article.tools.length, article.slug).toBeGreaterThan(0);
      const ids = article.sections.map((section) => section.id);
      expect(new Set(ids).size, article.slug).toBe(ids.length);
      for (const id of ids) expect(id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(ids, "reserved by the page").not.toContain("questions");
      expect(ids, "reserved by the page").not.toContain("try-it");
      for (const section of article.sections) expect(section.blocks.length).toBeGreaterThan(0);
      const questions = article.faq.map((item) => item.question);
      expect(new Set(questions).size, article.slug).toBe(questions.length);
    }
  });

  it("names only real articles as related, never the article itself", () => {
    for (const article of BLOG_ARTICLES) {
      for (const slug of article.related) {
        expect(slug, article.slug).not.toBe(article.slug);
        expect(blogArticle(slug), slug).toBeDefined();
      }
      const related = relatedArticles(article);
      expect(related).not.toContain(article);
      expect(related.length).toBe(Math.min(3, BLOG_ARTICLES.length - 1));
      expect(related.slice(0, article.related.length).map((other) => other.slug)).toEqual(
        article.related.slice(0, 3),
      );
    }
  });

  it("links only pages the site serves, or https pages elsewhere", () => {
    for (const article of BLOG_ARTICLES) {
      for (const href of inlines(article).flatMap(inlineLinks)) {
        if (href.startsWith("/")) {
          expect(pageKey(href), href).not.toBeNull();
          const slug = blogSlugOf(href);
          if (slug) expect(blogArticle(slug), href).toBeDefined();
        } else expect(href, href).toMatch(/^https:\/\//);
      }
    }
  });

  it("writes for job seekers anywhere: no local-only terms, promises or unsourced statistics", () => {
    for (const article of BLOG_ARTICLES) {
      const words = articleWords(article);
      expect(words, article.slug).not.toMatch(LOCAL_ONLY);
      expect(words, article.slug).not.toMatch(PROMISES);
      expect(words, article.slug).not.toMatch(STATISTICS);
      expect(article.description, article.slug).not.toMatch(LOCAL_ONLY);
    }
  });

  it("names a Pro tool as Pro wherever an article describes it", () => {
    expect(toolPlan("resumeChecker")).toBe(PLANS.free.name);
    expect(toolPlan("jobMatch")).toBe(PLANS.free.name);
    for (const article of BLOG_ARTICLES) {
      for (const section of article.sections) {
        for (const block of section.blocks) {
          if (block.type !== "tool" || !block.text) continue;
          if (toolPlan(block.tool) === PLANS.pro.name) {
            expect(block.text, block.tool).toContain(PLANS.pro.name);
          }
        }
      }
    }
    for (const id of Object.keys(BLOG_TOOLS) as BlogToolId[]) {
      expect(pageKey(BLOG_TOOLS[id].href), id).not.toBeNull();
    }
  });
});

describe("inline text", () => {
  it("reads bold words and links, and keeps everything else as written", () => {
    expect(inlineParts("Use **one proof point** and the [job match check](/job-match).")).toEqual([
      { kind: "text", text: "Use " },
      { kind: "strong", text: "one proof point" },
      { kind: "text", text: " and the " },
      { kind: "link", text: "job match check", href: "/job-match" },
      { kind: "text", text: "." },
    ]);
    expect(inlineParts("A [bracket] and a * star stay.")).toEqual([
      { kind: "text", text: "A [bracket] and a * star stay." },
    ]);
    expect(inlineText("**Bold** and [a link](/x)")).toBe("Bold and a link");
    expect(inlineLinks("[a](/a) and [b](https://example.com/b)")).toEqual([
      "/a",
      "https://example.com/b",
    ]);
  });
});

describe("the sample article", () => {
  const article = blogArticle("tell-me-about-yourself")!;

  it("opens with a three-part template to copy, blanks and all", () => {
    expect(article.top?.kind).toBe("template");
    const text = topText(article.top!);
    expect(text.split("\n\n").map((part) => part.split(":")[0])).toEqual([
      "Present",
      "Past",
      "Future",
    ]);
    expect(text).toMatch(/\[your role or field\]/);
    expect(text).not.toMatch(/\*\*|\]\(/);
  });

  it("gives an example for a new grad, a career switcher and an experienced hire", () => {
    const examples = article.sections
      .flatMap((section) => section.blocks)
      .flatMap((block) => (block.type === "example" ? [block.title] : []));
    expect(examples).toEqual(["New grad", "Career switcher", "Experienced hire"]);
  });

  it("points to the job match check and resume checker pages", () => {
    expect(article.tools).toEqual(expect.arrayContaining(["jobMatch", "resumeChecker"]));
  });

  it("counts its words and reading time from what a reader sees", () => {
    expect(wordCount(article)).toBeGreaterThan(1000);
    expect(readingMinutes(article)).toBe(Math.round(wordCount(article) / 230));
    expect(articleWords(article)).not.toMatch(/\*\*|\]\(/);
  });

  it("flattens tables, examples and tool cards into plain lines", () => {
    const blocks = article.sections.flatMap((section) => section.blocks);
    const table = blocks.find((block) => block.type === "table")!;
    expect(blockLines(table)[1]).toBe(
      "- Part: Present; What to say: Your current role or studies, and one recent result; Length: Two or three sentences",
    );
    const tool = blocks.find((block) => block.type === "tool" && block.tool === "jobMatch")!;
    expect(blockLines(tool)).toEqual([
      `${BLOG_TOOLS.jobMatch.title}: ${tool.type === "tool" ? tool.text : ""}`,
    ]);
    expect(blockLines({ type: "tool", tool: "resumeChecker" })).toEqual([
      `Resume checker: ${BLOG_TOOLS.resumeChecker.text}`,
    ]);
  });
});

describe("blog SEO pages", () => {
  it("fits each title and description in a search result, and lists them for the sitemap", () => {
    const pages = [BLOG_INDEX_PAGE, ...BLOG_ARTICLES.map(blogArticlePage)];
    const { min, max } = SEO_LIMITS.description;
    for (const page of pages) {
      expect(fullTitle(page).length, page.path).toBeLessThanOrEqual(SEO_LIMITS.title);
      expect(page.description.length, page.path).toBeGreaterThanOrEqual(min);
      expect(page.description.length, page.path).toBeLessThanOrEqual(max);
    }
    for (const article of BLOG_ARTICLES) {
      expect(article.title.length, article.slug).toBeLessThan(60);
      expect(article.crumb.length, article.slug).toBeLessThanOrEqual(32);
      const page = blogArticlePage(article);
      expect(page.path).toBe(`/blog/${article.slug}`);
      expect(page.lastModified).toBe(article.updated);
    }
    expect(BLOG_INDEX_PAGE.lastModified).toBe(latestBlogUpdate());
    expect(seoPages()).toEqual(expect.arrayContaining(pages));
  });

  it("marks an article's share card as an article with its dates, byline and feed", () => {
    const article = BLOG_ARTICLES[0]!;
    const meta = pageMetadata({
      title: article.title,
      description: article.description,
      path: blogPath(article.slug),
      feeds: { "application/rss+xml": BLOG_FEED_PATH },
      article: {
        publishedTime: article.published,
        modifiedTime: article.updated,
        authors: [article.author],
        section: article.topic,
      },
    });
    expect(meta.alternates?.canonical).toBe(blogPath(article.slug));
    expect(meta.alternates?.languages).toBeUndefined();
    expect(meta.alternates?.types).toEqual({ "application/rss+xml": "/blog/rss.xml" });
    expect(meta.openGraph).toMatchObject({
      type: "article",
      publishedTime: article.published,
      modifiedTime: article.updated,
      authors: [BLOG_AUTHOR],
      section: article.topic,
      url: blogPath(article.slug),
      siteName: BRAND.name,
    });
  });

  it("files each article as an Article dated, credited and worded like the page", () => {
    for (const article of BLOG_ARTICLES) {
      const path = blogPath(article.slug);
      const node = blogArticleJsonLd(article, path, BASE);
      const url = `${BASE}${path}`;
      expect(node).toMatchObject({
        "@context": "https://schema.org",
        "@type": "Article",
        "@id": `${url}#article`,
        headline: article.title,
        description: article.description,
        url,
        mainEntityOfPage: url,
        datePublished: article.published,
        dateModified: article.updated,
        inLanguage: "en",
        image: `${BASE}/opengraph-image`,
        author: { "@type": "Organization", name: BLOG_AUTHOR, url: BASE },
        publisher: { "@type": "Organization", name: BRAND.name },
        articleSection: article.topic,
        wordCount: wordCount(article),
      });
      expect(JSON.stringify(node)).not.toMatch(/aggregateRating|review|ratingValue/);
    }
  });
});

describe("the blog feed", () => {
  const xml = blogRss(BASE);

  it("is RSS 2.0 that points at itself and the blog, newest article first", () => {
    expect(xml.startsWith('<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0"')).toBe(true);
    expect(xml).toContain(`<link>${BASE}${SEO_PATHS.blog}</link>`);
    expect(xml).toContain(`<atom:link href="${BASE}/blog/rss.xml" rel="self"`);
    expect(xml).toContain(`<lastBuildDate>${rssDate(latestBlogUpdate())}</lastBuildDate>`);
    const links = [...xml.matchAll(/<item>[\s\S]*?<link>([^<]+)<\/link>/g)].map((m) => m[1]);
    expect(links).toEqual(BLOG_ARTICLES.map((article) => `${BASE}${blogPath(article.slug)}`));
    for (const article of BLOG_ARTICLES) {
      expect(xml).toContain(`<title>${escapeXml(article.title)}</title>`);
      expect(xml).toContain(`<pubDate>${rssDate(article.published)}</pubDate>`);
      expect(xml).toContain(`<description>${escapeXml(article.description)}</description>`);
    }
    expect(xml.match(/<item>/g)?.length).toBe(BLOG_ARTICLES.length);
  });

  it("escapes what XML can't hold and dates days at midnight UTC", () => {
    expect(escapeXml(`Tom & "Jerry" <it's>`)).toBe("Tom &amp; &quot;Jerry&quot; &lt;it&apos;s&gt;");
    expect(rssDate("2026-12-01")).toBe("Tue, 01 Dec 2026 00:00:00 GMT");
    expect(xml).not.toMatch(/&(?!amp;|lt;|gt;|quot;|apos;)/);
  });
});

// Each language's own words for a promise or a statistic without a source (the English ones are above).
const TRANSLATED_RULES: Partial<Record<Locale, { promises: RegExp; statistics: RegExp }>> = {
  es: {
    promises:
      /garantizad[oa]s?|garantiza(?:mos)?\b|super(?:ar|a|arás) el (?:filtro )?ats|vencer al ats|100 ?% ats|a prueba de ats|conseguirás (?:el|un|ese) (?:trabajo|empleo|puesto)/i,
    statistics:
      /\d+(?:[.,]\d+)?\s?%|\bpor ?ciento\b|\b(?:los )?estudios (?:muestran|demuestran|indican)\b|\bseg[uú]n (?:un|una) (?:estudio|encuesta)\b|\b\d+ de cada \d+\b/i,
  },
  "pt-BR": {
    promises:
      /garantid[oa]s?|garantir|garanta|garantimos|garantia|garante|vencer o ats|burlar o ats|à prova de ats|100 ?% ats|vai conseguir (?:o|um|esse) (?:emprego|trabalho)/i,
    statistics:
      /\d+(?:[.,]\d+)?\s?%|\bpor ?cento\b|estudos (?:mostram|demonstram|indicam)|segundo (?:um|uma) (?:estudo|pesquisa)|\b\d+ (?:em|de) cada \d+\b/i,
  },
  fr: {
    promises:
      /garanti(?:e|s|es|r|ssons|t)?\b|passer (?:le filtre |les filtres )?(?:de l'|l'|les )?ats|battre l'ats|déjouer l'ats|100\s?%\s?ats|à l'épreuve des ats|tu (?:décrocheras|obtiendras) (?:le|un|ce) (?:poste|job|emploi)/i,
    statistics:
      /\d+(?:[.,]\d+)?\s?%|\bpour ?cent\b|\b(?:les )?études (?:montrent|prouvent|démontrent|indiquent)\b|\bselon (?:une|un) (?:étude|enquête|sondage)\b|\b\d+ sur \d+\b/i,
  },
  de: {
    promises:
      /garantiert|garantieren|100 ?% ?ATS|ATS-sicher|(?:überlist|austrick|knack|schlag|besieg)\w* (?:das|den) ATS|das ATS (?:überlisten|austricksen|knacken|schlagen|besiegen)|wirst (?:den|die|diese[nr]?) (?:Job|Stelle) bekommen/i,
    statistics:
      /\d+(?:[.,]\d+)?\s?%|\bProzent\b|\bStudien (?:zeigen|belegen|beweisen)\b|\blaut (?:einer|einem) (?:Studie|Umfrage)\b|\b\d+ von \d+\b/i,
  },
};

describe("translated articles (docs/blog-translation.md)", () => {
  const locales = Object.keys(BLOG_TRANSLATIONS) as Locale[];

  it("registers each language that has articles, and only those", async () => {
    expect(locales).toContain("es");
    expect(hasBlogIn("en")).toBe(true);
    for (const locale of ["es", "pt-BR", "fr", "de"] as const) {
      const articles = await blogArticlesIn(locale);
      expect(hasBlogIn(locale), locale).toBe(articles.length > 0);
      expect(await isPublished(locale, SEO_PATHS.blog), locale).toBe(articles.length > 0);
    }
    expect(await blogArticlesIn("en")).toBe(BLOG_ARTICLES);
    // An article or page a language doesn't have is no page there.
    expect(await isPublished("es", "/blog/no-such-article")).toBe(false);
    expect(await isPublished("es", SEO_PATHS.hiringReport)).toBe(false);
    expect(await isPublished("fr", SEO_PATHS.hiringReport)).toBe(false);
  });

  it("has every Spanish article", async () => {
    const slugs = (await blogArticlesIn("es")).map((article) => article.slug);
    expect([...slugs].sort()).toEqual(BLOG_ARTICLES.map((article) => article.slug).sort());
  });

  for (const locale of locales) {
    describe(locale, async () => {
      const articles = await blogArticlesIn(locale);
      const english = (article: BlogArticle) => blogArticle(article.slug)!;

      it("translates each English article once, newest first then in the English order", () => {
        const slugs = articles.map((article) => article.slug);
        expect(new Set(slugs).size).toBe(slugs.length);
        for (const article of articles)
          expect(blogArticle(article.slug), article.slug).toBeDefined();
        const englishOrder = BLOG_ARTICLES.map((article) => article.slug).filter((slug) =>
          slugs.includes(slug),
        );
        const days = articles.map((article) => article.published);
        expect(days).toEqual([...days].sort().reverse());
        if (new Set(days).size === 1) expect(slugs).toEqual(englishOrder);
      });

      it("dates each translation with its own real days, updated on or after published", () => {
        for (const article of articles) {
          for (const day of [article.published, article.updated]) {
            expect(day, article.slug).toMatch(DAY);
            expect(new Date(`${day}T00:00:00Z`).toISOString().slice(0, 10)).toBe(day);
          }
          expect(article.updated >= article.published, article.slug).toBe(true);
        }
      });

      it("holds each one to the English bar, with the English article's structure", () => {
        for (const article of articles) {
          const source = english(article);
          expect(article.author, article.slug).toBe(BLOG_AUTHOR);
          expect(article.lead.length, article.slug).toBeGreaterThan(60);
          expect(article.sections.length, article.slug).toBeGreaterThanOrEqual(3);
          expect(article.faq.length, article.slug).toBeGreaterThanOrEqual(3);
          expect(
            article.sections.map((section) => section.id),
            article.slug,
          ).toEqual(source.sections.map((section) => section.id));
          for (const section of article.sections) expect(section.blocks.length).toBeGreaterThan(0);
          expect(article.faq.length, article.slug).toBe(source.faq.length);
          const questions = article.faq.map((item) => item.question);
          expect(new Set(questions).size, article.slug).toBe(questions.length);
          expect(article.top?.kind, article.slug).toBe(source.top?.kind);
          if (article.top?.kind === "template" && source.top?.kind === "template")
            expect(article.top.parts.length, article.slug).toBe(source.top.parts.length);
          expect(article.tools, article.slug).toEqual(source.tools);
          expect(article.related, article.slug).toEqual(source.related);
          // Not the English words left in place.
          expect(article.title, article.slug).not.toBe(source.title);
          expect(article.description, article.slug).not.toBe(source.description);
          expect(article.lead, article.slug).not.toBe(source.lead);
        }
      });

      it("fits each title and description in a search result", () => {
        const { min, max } = SEO_LIMITS.description;
        for (const article of articles) {
          const page = blogArticlePage(article);
          expect(article.title.length, article.slug).toBeLessThan(60);
          expect(article.crumb.length, article.slug).toBeLessThanOrEqual(32);
          expect(fullTitle(page).length, article.slug).toBeLessThanOrEqual(SEO_LIMITS.title);
          expect(article.description.length, article.slug).toBeGreaterThanOrEqual(min);
          expect(article.description.length, article.slug).toBeLessThanOrEqual(max);
        }
      });

      it("links only pages published in this language (no 404s), or https pages elsewhere", async () => {
        for (const article of articles) {
          for (const href of inlines(article).flatMap(inlineLinks)) {
            if (href.startsWith("/")) {
              const path = href.replace(/[?#].*$/, "");
              expect(await isPublished(locale, path), `${article.slug}: ${href}`).toBe(true);
            } else expect(href, `${article.slug}: ${href}`).toMatch(/^https:\/\//);
          }
          for (const tool of article.tools)
            expect(await isPublished(locale, BLOG_TOOLS[tool].href), tool).toBe(true);
        }
      });

      it("makes no promises and cites no statistics without a source", () => {
        const rules = TRANSLATED_RULES[locale];
        expect(rules, `add ${locale} to TRANSLATED_RULES`).toBeDefined();
        for (const article of articles) {
          const words = articleWords(article);
          expect(words, article.slug).not.toMatch(rules!.promises);
          expect(words, article.slug).not.toMatch(rules!.statistics);
          expect(words, article.slug).not.toMatch(/\*\*|\]\(/);
        }
      });

      it("names a Pro tool as Pro", () => {
        for (const article of articles) {
          for (const block of article.sections.flatMap((section) => section.blocks)) {
            if (block.type === "tool" && block.text && toolPlan(block.tool) === PLANS.pro.name)
              expect(block.text, block.tool).toContain(PLANS.pro.name);
          }
        }
      });

      it("files each one as an Article in its language at its own address", () => {
        for (const article of articles) {
          const path = `/${locale.toLowerCase()}${blogPath(article.slug)}`;
          expect(blogArticleJsonLd(article, path, BASE, locale)).toMatchObject({
            headline: article.title,
            url: `${BASE}${path}`,
            inLanguage: locale,
            datePublished: article.published,
          });
        }
      });
    });
  }
});
