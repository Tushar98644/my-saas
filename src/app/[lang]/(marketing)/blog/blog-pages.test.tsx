import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { languageLinks } from "@/components/site/language-links";
import { SiteFooter } from "@/components/site-v2/site-footer";
import { PLANS } from "@/config/plans";
import { appUrl } from "@/lib/env";
import { setRootLang } from "@/i18n/testing";
import { isPublished, publishedLocales } from "@/i18n/publish";
import { BLOG_ARTICLES, BLOG_AUTHOR, topText } from "@/lib/seo-pages/blog";
import { inlineText } from "@/lib/seo-pages/blog/inline";
import { BLOG_TOOLS } from "@/lib/seo-pages/blog/tools";
import sitemap from "@/app/sitemap";
import { llmsFullTxt } from "@/app/llms-full.txt/full-text";
import { llmsTxt } from "@/lib/seo-pages/llms";
import FreeToolsPage from "../free-tools/page";
import ArticlePage, {
  generateMetadata as articleMetadata,
  generateStaticParams,
} from "./[slug]/page";
import BlogPage, { generateMetadata as blogMetadata } from "./page";

vi.mock("next/font/google", () => {
  const font = () => () => ({ className: "face", variable: "", style: { fontFamily: "serif" } });
  return { Inter: font(), EB_Garamond: font(), Geist_Mono: font() };
});

vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  usePathname: () => "/blog",
  useRouter: () => ({ prefetch: () => {}, push: () => {} }),
}));

type Node = Record<string, unknown>;

const BASE = "https://www.ottosensei.com";
// The origin rendered pages and the sitemap use in tests.
const ORIGIN = appUrl();
const SLUG = "tell-me-about-yourself";
const article = BLOG_ARTICLES.find((one) => one.slug === SLUG)!;

const decode = (html: string) =>
  html
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
const words = (html: string) =>
  decode(html.replace(/<[^>]+>/g, ""))
    .replace(/\s+/g, " ")
    .trim();
// Words with a space where each tag was, for text split across elements.
const spaced = (html: string) => words(html.replace(/</g, " <"));

function nodesOf(html: string): Node[] {
  const scripts = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  return scripts.flatMap((match) => {
    const data = JSON.parse(match[1]!) as Node;
    return (data["@graph"] as Node[] | undefined) ?? [data];
  });
}

const ofType = (html: string, type: string) =>
  nodesOf(html).filter((node) => node["@type"] === type);

const articleHtml = async () =>
  renderToStaticMarkup(await ArticlePage({ params: Promise.resolve({ slug: SLUG }) }));

afterEach(() => setRootLang("en"));

describe("a blog article", () => {
  it("prerenders every article", () => {
    expect(generateStaticParams()).toEqual(BLOG_ARTICLES.map(({ slug }) => ({ slug })));
  });

  it("shows its title, byline, date, template and every section", async () => {
    const html = await articleHtml();
    const text = words(html);
    expect(html).toMatch(
      /<h1[^>]*>How to answer “Tell me about yourself” \(with a template\)<\/h1>/,
    );
    expect(text).toContain(`By the ${BLOG_AUTHOR}`);
    expect(html).toContain(`<time dateTime="${article.updated}">Updated December 1, 2026</time>`);
    expect(text).toMatch(/\d+ min read/);
    expect(text).toContain("Copy template");
    for (const part of article.top!.kind === "template" ? article.top!.parts : []) {
      expect(text).toContain(part.label);
      expect(text).toContain(part.text);
    }
    for (const section of article.sections) {
      expect(html).toContain(
        `<h2 id="${section.id}">${section.title.replace(/'/g, "&#x27;")}</h2>`,
      );
    }
    expect(topText(article.top!)).toContain("Present: I'm a [your role or field]");
  });

  it("links Otto's job match check and resume checker as free", async () => {
    const html = await articleHtml();
    expect(html).toContain(`href="${BLOG_TOOLS.jobMatch.href}"`);
    expect(html).toContain(`href="${BLOG_TOOLS.resumeChecker.href}"`);
    const links = (href: string) =>
      [...html.matchAll(new RegExp(`<a[^>]*href="${href}"[\\s\\S]*?</a>`, "g"))].map((match) =>
        spaced(match[0]),
      );
    expect(links("/job-match")).toContain(
      `Job match check ${PLANS.free.name} ${BLOG_TOOLS.jobMatch.text}`,
    );
    expect(links("/resume-checker")).toContain(
      `Resume checker ${PLANS.free.name} ${BLOG_TOOLS.resumeChecker.text}`,
    );
    expect(links("/resume-checker")).toContain("resume checker");
  });

  it("marks up the article and its breadcrumbs, and shows its questions as written", async () => {
    const html = await articleHtml();
    const [node] = ofType(html, "Article");
    expect(node).toMatchObject({
      headline: article.title,
      datePublished: article.published,
      dateModified: article.updated,
      author: { name: BLOG_AUTHOR },
    });
    const [crumbs] = ofType(html, "BreadcrumbList");
    expect((crumbs?.itemListElement as Node[]).map((item) => [item.name, item.item])).toEqual([
      ["Home", ORIGIN],
      ["Blog", `${ORIGIN}/blog`],
      [article.crumb, `${ORIGIN}/blog/${SLUG}`],
    ]);
    const visible = [...html.matchAll(/<details[^>]*>([\s\S]*?)<\/details>/g)].map((match) => {
      const [, summary = "", answer = ""] = /<summary[^>]*>([\s\S]*?)<\/summary>([\s\S]*)/.exec(
        match[1]!,
      )!;
      return { question: words(summary), answer: words(answer) };
    });
    const asked = article.faq.map((item) => ({
      question: item.question,
      answer: inlineText(item.answer),
    }));
    // The page's own contents menu is a <details> too; the questions are the rest.
    expect(asked.length).toBeGreaterThan(0);
    expect(visible.slice(-asked.length)).toEqual(asked);
    // FAQPage earns no rich result here, so the questions are shown, not marked up.
    expect(ofType(html, "FAQPage")).toEqual([]);
  });

  it("has English metadata only: its own canonical, no other languages, article dates and the feed", async () => {
    const meta = await articleMetadata({ params: Promise.resolve({ slug: SLUG }) });
    expect(meta.title).toEqual({ absolute: article.title });
    expect(meta.description).toBe(article.description);
    expect(meta.alternates?.canonical).toBe(`/blog/${SLUG}`);
    expect(meta.alternates?.languages).toBeUndefined();
    expect(meta.alternates?.types).toEqual({ "application/rss+xml": "/blog/rss.xml" });
    expect(meta.openGraph).toMatchObject({
      type: "article",
      url: `/blog/${SLUG}`,
      publishedTime: article.published,
      modifiedTime: article.updated,
      locale: "en_US",
    });
    expect(meta.openGraph).not.toHaveProperty("alternateLocale");
  });

  it("is a 404 for an unknown slug", async () => {
    await expect(articleMetadata({ params: Promise.resolve({ slug: "nope" }) })).rejects.toThrow();
  });
});

describe("the blog index", () => {
  it("leads with the newest article and its template, and lists every article", async () => {
    const html = renderToStaticMarkup(await BlogPage());
    expect(html).toMatch(/<h1[^>]*>Job search guides/);
    for (const one of BLOG_ARTICLES) expect(html).toContain(`href="/blog/${one.slug}"`);
    expect(words(html)).toContain(`Latest · ${BLOG_ARTICLES[0]!.topic}`);
    expect(html).toContain('href="/blog/rss.xml"');
    expect(ofType(html, "ItemList")).toEqual([]);
  });

  it("has its own canonical and the feed", async () => {
    const meta = await blogMetadata();
    expect(meta.alternates?.canonical).toBe("/blog");
    expect(meta.alternates?.languages).toBeUndefined();
    expect(meta.openGraph).toMatchObject({ type: "website", url: "/blog" });
  });
});

describe("the blog in other languages", () => {
  it("is published in English only, so no other language lists or serves it", async () => {
    expect(await publishedLocales("/blog")).toEqual(["en"]);
    expect(await publishedLocales(`/blog/${SLUG}`)).toEqual(["en"]);
    for (const locale of ["es", "pt-BR", "fr", "de"] as const) {
      expect(await isPublished(locale, "/blog"), locale).toBe(false);
    }
  });

  it("is linked from the English footer and free tools page, and nowhere in Spanish", async () => {
    const links = await languageLinks();
    const footer = (locale: "en" | "es") =>
      SiteFooter({ locale, languages: links }).then((node) => renderToStaticMarkup(node));
    expect(await footer("en")).toContain('href="/blog"');
    expect(await footer("es")).not.toContain("/blog");
    expect(renderToStaticMarkup(await FreeToolsPage())).toContain(
      `href="/blog/${BLOG_ARTICLES[0]!.slug}"`,
    );
    setRootLang("es");
    expect(renderToStaticMarkup(await FreeToolsPage())).not.toContain("/blog");
  });

  it("lists each article once in the sitemap, English only, with its date", async () => {
    const entries = await sitemap();
    const blog = entries.filter((entry) => entry.url.includes("/blog"));
    expect(blog.map((entry) => [entry.url, entry.lastModified])).toEqual([
      [
        `${ORIGIN}/blog`,
        BLOG_ARTICLES.map((one) => one.updated)
          .sort()
          .at(-1),
      ],
      ...BLOG_ARTICLES.map((one) => [`${ORIGIN}/blog/${one.slug}`, one.updated]),
    ]);
    for (const entry of blog) expect(entry.alternates).toBeUndefined();
  });

  it("puts each article in llms.txt and its full text in llms-full.txt", () => {
    const links = llmsTxt(BASE);
    const full = llmsFullTxt(BASE, { pro: ["month", "year"], max: ["month"] });
    expect(links).toMatch(/^## Blog$/m);
    expect(full).toContain(`## Blog\n\nPage: ${BASE}/blog\n`);
    for (const one of BLOG_ARTICLES) {
      expect(links).toContain(`(${BASE}/blog/${one.slug})`);
      expect(full).toContain(`### ${one.title}\n\nPage: ${BASE}/blog/${one.slug}`);
      for (const item of one.faq) expect(full).toContain(inlineText(item.answer));
    }
    expect(full).toContain(topText(article.top!));
  });
});
