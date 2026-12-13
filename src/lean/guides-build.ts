// Writes the guide pages (waves 4-6 of docs/page-weight/REPORT.md): resume examples, the blog, comparisons and ATS
// guides with their hubs, in every language that publishes each one. A language or item with no file is the 404,
// as dynamicParams = false and requirePublished made it on the App Router pages.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { ENABLED_LOCALES, type Locale } from "@/i18n/config";
import { isPublished } from "@/i18n/publish";
import { ATS_IDS } from "@/lib/seo-pages/ats";
import { blogArticlesIn } from "@/lib/seo-pages/blog";
import { COMPETITORS } from "@/lib/seo-pages/compare";
import { ROLE_EXAMPLES } from "@/lib/seo-pages/examples";
import { competitorsIn } from "@/lib/seo-pages/locales";
import { examplesIn } from "@/lib/seo-pages/locales/examples";
import { atsPath, blogPath, comparePath, examplePath, SEO_PATHS } from "@/lib/seo-pages/paths";
import type { LeanAssets } from "./assets";
import type { LeanPage } from "./build";
import {
  atsGuideFile,
  atsGuideIn,
  atsIndexFile,
  renderAtsGuide,
  renderAtsIndex,
} from "./pages/ats";
import { blogArticleFile, blogIndexFile, renderBlogArticle, renderBlogIndex } from "./pages/blog";
import { compareFile, compareIndexFile, renderCompare, renderCompareIndex } from "./pages/compare";
import {
  exampleFile,
  examplesIndexFile,
  renderExample,
  renderExamplesIndex,
} from "./pages/resume-examples";

type Published = (locale: Locale, path: string) => Promise<boolean>;
type Entry = { path: string; file: string; render: () => Promise<string> };

// Every guide page of one language, hubs first.
async function entriesIn(locale: Locale, assets: LeanAssets): Promise<Entry[]> {
  const [examples, competitors, articles] = await Promise.all([
    examplesIn(locale),
    competitorsIn(locale),
    blogArticlesIn(locale),
  ]);
  const bySlug = <T extends { slug: string }>(list: readonly T[], slug: string) =>
    list.find((item) => item.slug === slug);
  return [
    {
      path: SEO_PATHS.resumeExamples,
      file: examplesIndexFile(locale),
      render: () => renderExamplesIndex(locale, assets),
    },
    ...ROLE_EXAMPLES.flatMap(({ slug }) => {
      const example = bySlug(examples, slug);
      return example
        ? [
            {
              path: examplePath(slug),
              file: exampleFile(locale, slug),
              render: () => renderExample(locale, example, assets),
            },
          ]
        : [];
    }),
    {
      path: SEO_PATHS.compare,
      file: compareIndexFile(locale),
      render: () => renderCompareIndex(locale, assets),
    },
    ...COMPETITORS.flatMap(({ slug }) => {
      const competitor = bySlug(competitors, slug);
      return competitor
        ? [
            {
              path: comparePath(slug),
              file: compareFile(locale, slug),
              render: () => renderCompare(locale, competitor, assets),
            },
          ]
        : [];
    }),
    {
      path: SEO_PATHS.ats,
      file: atsIndexFile(locale),
      render: () => renderAtsIndex(locale, assets),
    },
    ...ATS_IDS.map((id) => ({
      path: atsPath(id),
      file: atsGuideFile(locale, id),
      render: async () => renderAtsGuide(locale, await atsGuideIn(locale, id), assets),
    })),
    {
      path: SEO_PATHS.blog,
      file: blogIndexFile(locale),
      render: () => renderBlogIndex(locale, assets),
    },
    // The language's own articles: every English one, or those translated (docs/blog-translation.md).
    ...articles.map((article) => ({
      path: blogPath(article.slug),
      file: blogArticleFile(locale, article.slug),
      render: () => renderBlogArticle(locale, article, assets),
    })),
  ];
}

export async function writeGuidePages(
  publicDir: string,
  assets: LeanAssets,
  published: Published = isPublished,
): Promise<LeanPage[]> {
  const pages: LeanPage[] = [];
  for (const locale of ENABLED_LOCALES) {
    for (const entry of await entriesIn(locale, assets)) {
      if (!(await published(locale, entry.path))) continue;
      const target = path.join(publicDir, entry.file);
      await mkdir(path.dirname(target), { recursive: true });
      await writeFile(target, await entry.render());
      pages.push({ locale, path: entry.path, file: entry.file });
    }
  }
  return pages;
}
