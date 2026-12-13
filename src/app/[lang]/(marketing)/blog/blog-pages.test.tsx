import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, describe, expect, it, vi } from "vitest";
import { languageLinks } from "@/components/site/language-links";
import { SiteFooter } from "@/components/site-v2/site-footer";
import { appUrl } from "@/lib/env";
import { setRootLang } from "@/i18n/testing";
import { isPublished, publishedLocales } from "@/i18n/publish";
import { BLOG_ARTICLES, blogArticlesIn, latestBlogUpdate, topText } from "@/lib/seo-pages/blog";
import { inlineText } from "@/lib/seo-pages/blog/inline";
import sitemap from "@/app/sitemap";
import { llmsFullTxt } from "@/app/llms-full.txt/full-text";
import { llmsTxt, translatedBlogs } from "@/lib/seo-pages/llms";
import FreeToolsPage from "../free-tools/page";
vi.mock("next/font/google", () => {
  const font = () => () => ({ className: "face", variable: "", style: { fontFamily: "serif" } });
  return { Inter: font(), EB_Garamond: font(), Geist_Mono: font() };
});

vi.mock("next/navigation", async (original) => ({
  ...(await original<typeof import("next/navigation")>()),
  usePathname: () => "/blog",
  useRouter: () => ({ prefetch: () => {}, push: () => {} }),
}));

// The origin the sitemap uses in tests.
const ORIGIN = appUrl();
const BASE = "https://www.ottosensei.com";
const SLUG = "tell-me-about-yourself";
const article = BLOG_ARTICLES.find((one) => one.slug === SLUG)!;

afterEach(() => setRootLang("en"));

// The article and the index themselves are lean files now: src/lean/pages/blog.test.ts.
describe("the blog in other languages (docs/blog-translation.md)", () => {
  it("is published in English and each language with translated articles, article by article", async () => {
    expect(await publishedLocales("/blog")).toEqual(["en", "es", "pt-BR", "fr", "de"]);
    expect(await publishedLocales(`/blog/${SLUG}`)).toEqual(["en", "es", "pt-BR", "fr", "de"]);
    expect(await isPublished("fr", "/blog/no-such-article")).toBe(false);
  });

  it("is linked from the footer and free tools page in each language that has it", async () => {
    const links = await languageLinks();
    const footer = (locale: "en" | "es" | "fr") =>
      SiteFooter({ locale, languages: links }).then((node) => renderToStaticMarkup(node));
    expect(await footer("en")).toContain('href="/blog"');
    expect(await footer("es")).toContain('href="/es/blog"');
    expect(await footer("fr")).toContain('href="/fr/blog"');
    expect(renderToStaticMarkup(await FreeToolsPage())).toContain(
      `href="/blog/${BLOG_ARTICLES[0]!.slug}"`,
    );
    setRootLang("es");
    const spanish = await blogArticlesIn("es");
    const page = renderToStaticMarkup(await FreeToolsPage());
    expect(page).toContain(`href="/es/blog/${spanish[0]!.slug}"`);
    expect(page).toContain(spanish[0]!.title);
    expect(page).not.toMatch(/href="\/blog/);
    setRootLang("fr");
    const french = await blogArticlesIn("fr");
    expect(renderToStaticMarkup(await FreeToolsPage())).toContain(
      `href="/fr/blog/${french[0]!.slug}"`,
    );
  });

  it("lists each article in the sitemap with its date, and each translation with its own", async () => {
    const entries = await sitemap();
    const english = entries.filter((entry) => /^[^/]+\/\/[^/]+\/blog(?:\/|$)/.test(entry.url));
    expect(english.map((entry) => [entry.url, entry.lastModified])).toEqual([
      [`${ORIGIN}/blog`, latestBlogUpdate()],
      ...BLOG_ARTICLES.map((one) => [`${ORIGIN}/blog/${one.slug}`, one.updated]),
    ]);
    const spanish = await blogArticlesIn("es");
    const es = spanish.find((one) => one.slug === SLUG)!;
    const entry = entries.find((one) => one.url === `${ORIGIN}/es/blog/${SLUG}`);
    expect(entry?.lastModified).toBe(es.updated);
    expect(entry?.alternates?.languages).toEqual({
      en: `${ORIGIN}/blog/${SLUG}`,
      es: `${ORIGIN}/es/blog/${SLUG}`,
      "pt-BR": `${ORIGIN}/pt-br/blog/${SLUG}`,
      fr: `${ORIGIN}/fr/blog/${SLUG}`,
      de: `${ORIGIN}/de/blog/${SLUG}`,
      "x-default": `${ORIGIN}/blog/${SLUG}`,
    });
    expect(entries.find((one) => one.url === `${ORIGIN}/es/blog`)?.lastModified).toBe(
      latestBlogUpdate(spanish),
    );
    for (const prefix of ["pt-br", "fr", "de"]) {
      expect(
        entries.some((one) => one.url === `${ORIGIN}/${prefix}/blog/${SLUG}`),
        prefix,
      ).toBe(true);
    }
  });

  it("puts each article in llms.txt, translations under their language, and its full text in llms-full.txt", async () => {
    const links = llmsTxt(BASE, await translatedBlogs());
    const full = llmsFullTxt(BASE, { pro: ["month", "year"], max: ["month"] });
    expect(links).toMatch(/^## Blog$/m);
    expect(links).toMatch(/^## Blog \(Español\)$/m);
    expect(full).toContain(`## Blog\n\nPage: ${BASE}/blog\n`);
    for (const one of BLOG_ARTICLES) {
      expect(links).toContain(`(${BASE}/blog/${one.slug})`);
      expect(links).toContain(`(${BASE}/es/blog/${one.slug})`);
      expect(full).toContain(`### ${one.title}\n\nPage: ${BASE}/blog/${one.slug}`);
      for (const item of one.faq) expect(full).toContain(inlineText(item.answer));
    }
    expect(full).toContain(topText(article.top!));
    expect(full).not.toContain("/es/blog");
  });
});
