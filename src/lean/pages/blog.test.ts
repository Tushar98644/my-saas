import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { PLANS } from "@/config/plans";
import { pageKey } from "@/i18n/pages";
import { resetEnvForTests } from "@/lib/env";
import {
  BLOG_ARTICLES,
  BLOG_AUTHOR,
  blogArticlesIn,
  relatedArticles,
  topText,
} from "@/lib/seo-pages/blog";
import { inlineText } from "@/lib/seo-pages/blog/inline";
import { BLOG_TOOLS } from "@/lib/seo-pages/blog/tools";
import { TEST_ASSETS } from "../assets";
import { headTags, ORIGIN } from "../testing";
import { jsonLdTypes } from "../testing-live";
import { renderBlogArticle, renderBlogIndex } from "./blog";
import { nodesOf, text } from "./guide-checks";

beforeAll(() => {
  vi.stubEnv("NEXT_PUBLIC_APP_URL", ORIGIN);
  resetEnvForTests();
});
afterAll(() => {
  vi.unstubAllEnvs();
  resetEnvForTests();
});

const SLUG = "tell-me-about-yourself";
const article = BLOG_ARTICLES.find((one) => one.slug === SLUG)!;
const render = () => renderBlogArticle("en", article, TEST_ASSETS);
type Node = Record<string, unknown>;

describe("a lean blog article", () => {
  it("shows its title, byline, date, template and every section", async () => {
    const html = await render();
    // The template's blanks are <mark>s inside the sentence.
    const words = text(html.replace(/<\/?mark>/g, ""));
    expect(html).toMatch(
      /<h1[^>]*>How to answer “Tell me about yourself” \(with a template\)<\/h1>/,
    );
    expect(words).toContain(`By the ${BLOG_AUTHOR}`);
    expect(html).toContain(`<time datetime=${article.updated}>Updated December 1, 2026</time>`);
    expect(words).toMatch(/\d+ min read/);
    expect(words).toContain("Copy template");
    for (const part of article.top!.kind === "template" ? article.top!.parts : []) {
      expect(words).toContain(part.label);
      expect(words).toContain(part.text);
    }
    for (const section of article.sections) {
      expect(html).toMatch(new RegExp(`<h2 id="?${section.id}"?>`));
      expect(words).toContain(section.title);
    }
    expect(topText(article.top!)).toContain("Present: I'm a [your role or field]");
    expect(html).toContain(`<script type=module src=${TEST_ASSETS.guides!.blog}>`);
  });

  it("links Otto's job match check and resume checker as free", async () => {
    const html = await render();
    const links = (href: string) =>
      [...html.matchAll(new RegExp(`<a[^>]*href="?${href}[\\s">][\\s\\S]*?</a>`, "g"))].map(
        ([link]) => text(link),
      );
    expect(links(BLOG_TOOLS.jobMatch.href)).toContain(
      `Job match check ${PLANS.free.name} ${BLOG_TOOLS.jobMatch.text}`,
    );
    expect(links(BLOG_TOOLS.resumeChecker.href)).toContain(
      `Resume checker ${PLANS.free.name} ${BLOG_TOOLS.resumeChecker.text}`,
    );
    expect(links(BLOG_TOOLS.resumeChecker.href)).toContain("resume checker");
  });

  it("marks up the article and its breadcrumbs, and shows its questions as written", async () => {
    const html = await render();
    expect(jsonLdTypes(html)).toEqual(["Article", "BreadcrumbList"]);
    const [node, crumbs] = nodesOf(html);
    expect(node).toMatchObject({
      headline: article.title,
      datePublished: article.published,
      dateModified: article.updated,
      author: { name: BLOG_AUTHOR },
    });
    expect((crumbs?.itemListElement as Node[]).map((item) => [item.name, item.item])).toEqual([
      ["Home", ORIGIN],
      ["Blog", `${ORIGIN}/blog`],
      [article.crumb, `${ORIGIN}/blog/${SLUG}`],
    ]);
    const shown = [...html.matchAll(/<details[^>]*>([\s\S]*?)<\/details>/g)].map(([, inner]) => {
      const [, summary = "", answer = ""] = /<summary[^>]*>([\s\S]*?)<\/summary>([\s\S]*)/.exec(
        inner!,
      )!;
      return { question: text(summary), answer: text(answer) };
    });
    const asked = article.faq.map((item) => ({
      question: item.question,
      answer: inlineText(item.answer),
    }));
    // The phone's contents menu is a <details> too; the questions are the rest.
    expect(asked.length).toBeGreaterThan(0);
    expect(shown.slice(-asked.length)).toEqual(asked);
  });

  it("has its own canonical, the languages it is translated into, article dates and the feed", async () => {
    const html = await render();
    const tags = headTags(html);
    expect(tags).toContainEqual(["title", article.title]);
    expect(tags).toContainEqual(["description", article.description]);
    expect(tags).toContainEqual(["canonical", `${ORIGIN}/blog/${SLUG}`]);
    expect(tags.filter(([name]) => name?.startsWith("alternate:"))).toEqual([
      ["alternate:en", `${ORIGIN}/blog/${SLUG}`],
      ["alternate:es", `${ORIGIN}/es/blog/${SLUG}`],
      ["alternate:pt-BR", `${ORIGIN}/pt-br/blog/${SLUG}`],
      ["alternate:fr", `${ORIGIN}/fr/blog/${SLUG}`],
      ["alternate:de", `${ORIGIN}/de/blog/${SLUG}`],
      ["alternate:x-default", `${ORIGIN}/blog/${SLUG}`],
    ]);
    expect(tags).toContainEqual(["og:type", "article"]);
    expect(tags).toContainEqual(["og:locale", "en_US"]);
    expect(tags).toContainEqual(["article:published_time", article.published]);
    expect(tags).toContainEqual(["article:modified_time", article.updated]);
    expect(html).toMatch(
      /<link rel=alternate type="?application\/rss\+xml"? href="?https:\/\/www\.ottosensei\.com\/blog\/rss\.xml"?>/,
    );
  });
});

describe("the lean blog index", () => {
  it("leads with the newest article and its template, and lists every article", async () => {
    const html = await renderBlogIndex("en", TEST_ASSETS);
    expect(html).toMatch(/<h1[^>]*>Job search guides/);
    for (const one of BLOG_ARTICLES) expect(html).toContain(`href=/blog/${one.slug}>`);
    expect(text(html)).toContain(`Latest · ${BLOG_ARTICLES[0]!.topic}`);
    expect(html).toContain("href=/blog/rss.xml");
    expect(jsonLdTypes(html)).toEqual(["BreadcrumbList"]);
    const tags = headTags(html);
    expect(tags).toContainEqual(["canonical", `${ORIGIN}/blog`]);
    expect(tags).toContainEqual(["og:type", "website"]);
    expect(tags.filter(([name]) => name?.startsWith("alternate:")).map(([name]) => name)).toEqual([
      "alternate:en",
      "alternate:es",
      "alternate:pt-BR",
      "alternate:fr",
      "alternate:de",
      "alternate:x-default",
    ]);
  });
});

describe("the blog in Spanish", async () => {
  const articles = await blogArticlesIn("es");
  const spanish = articles.find((one) => one.slug === SLUG)!;
  const english = BLOG_ARTICLES.find((one) => one.slug === SLUG)!;
  // The page's own links, not the language picker's (<a lang=…>).
  const hrefs = (html: string) =>
    [...html.matchAll(/<a\b([^>]*)>/g)]
      .filter(([, attrs]) => !/\blang=/.test(attrs!))
      .flatMap(([, attrs]) => /href="?([^"\s>]+)/.exec(attrs!)?.[1] ?? []);

  it("prints the Spanish article with its Spanish words, links and metadata, and no feed", async () => {
    const html = await renderBlogArticle("es", spanish, TEST_ASSETS);
    const words = text(html.replace(/<\/?mark>/g, ""));
    expect(html).toContain("<html lang=es");
    expect(words).toContain(spanish.title);
    expect(words).toContain("Por el equipo de Otto Sensei");
    expect(words).toContain("Copiar plantilla");
    expect(words).toContain("Revisor de currículum");
    expect(words).not.toContain(english.title);
    expect(html).toContain('data-f="No se pudo copiar"');
    const tags = headTags(html);
    expect(tags).toContainEqual(["canonical", `${ORIGIN}/es/blog/${SLUG}`]);
    expect(tags).toContainEqual(["alternate:en", `${ORIGIN}/blog/${SLUG}`]);
    expect(tags).toContainEqual(["og:locale", "es_LA"]);
    expect(html).not.toContain("rss.xml");
    const [node, crumbs] = nodesOf(html);
    expect(node).toMatchObject({ inLanguage: "es", url: `${ORIGIN}/es/blog/${SLUG}` });
    expect((crumbs?.itemListElement as Node[]).map((item) => item.item)).toEqual([
      `${ORIGIN}/es`,
      `${ORIGIN}/es/blog`,
      `${ORIGIN}/es/blog/${SLUG}`,
    ]);
    // Every link to a public page is to its Spanish version (the app, /studio, has no language prefix).
    for (const href of hrefs(html).filter((one) => one.startsWith("/") && pageKey(one))) {
      expect(href, href).toMatch(/^\/es(?:[/?#]|$)/);
    }
    for (const one of relatedArticles(spanish, 3, articles))
      expect(html).toContain(`href=/es/blog/${one.slug}>`);
  });

  it("lists only the Spanish articles on the Spanish index, with its own title", async () => {
    const html = await renderBlogIndex("es", TEST_ASSETS);
    expect(html).toMatch(/<h1[^>]*>Guías para buscar empleo/);
    for (const one of articles) expect(html).toContain(`href=/es/blog/${one.slug}>`);
    expect(html).not.toMatch(/href="?\/blog\//);
    expect(html).not.toContain("rss.xml");
    expect(headTags(html)).toContainEqual(["canonical", `${ORIGIN}/es/blog`]);
  });
});
