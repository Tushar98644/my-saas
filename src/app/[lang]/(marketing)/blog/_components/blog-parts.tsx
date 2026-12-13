import { IntentLink } from "@/components/site/intent-link";
import { Icon } from "@/components/site-v2/icons";
import k from "@/components/site-v2/kit.module.css";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import type { Localize } from "@/i18n/pages";
import { type BlogArticle, readingMinutes } from "@/lib/seo-pages/blog";
import { SEO_PATHS, blogPath } from "@/lib/seo-pages/paths";
import { cn } from "@/lib/utils";
import { LINK_CLASSES } from "../../ats/_components/guide-parts";

// The blog's own pages are lean HTML now (src/lean/pages/blog.tsx); this is what App Router pages show of it.

type ArticleWords = Messages["blog"]["article"];

function readTime(article: BlogArticle, words: ArticleWords, format: Format): string {
  return fmt(words.readTime, { minutes: format.number(readingMinutes(article)) });
}

// The newest articles as hairline rows, for pages that point readers to the blog: the page language's own articles
// (blogArticlesIn), each linked in that language.
export function LatestArticles({
  t,
  format,
  articles,
  href,
  count = 3,
}: {
  t: Messages["blog"];
  format: Format;
  articles: readonly BlogArticle[];
  href: Localize;
  count?: number;
}) {
  return (
    <>
      <ul role="list" className={cn(k.rows, "mt-8 max-w-3xl")}>
        {articles.slice(0, count).map((article) => (
          <li key={article.slug}>
            <IntentLink
              href={href(blogPath(article.slug))}
              className="group flex min-h-16 items-center justify-between gap-6 rounded-lg py-5"
            >
              <span className="flex flex-col gap-1">
                <span className="text-[17px]/7 font-semibold tracking-[-0.015em] text-ink underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-(--line-2)">
                  {article.title}
                </span>
                <span className={k.note}>
                  {`${article.topic} · ${readTime(article, t.article, format)}`}
                </span>
              </span>
              <Icon
                name="arrow"
                className="size-5 shrink-0 text-subtle transition-transform group-hover:translate-x-0.5 group-hover:text-ink"
              />
            </IntentLink>
          </li>
        ))}
      </ul>
      <IntentLink
        href={href(SEO_PATHS.blog)}
        className={cn(LINK_CLASSES, "mt-8 inline-flex min-h-11 items-center self-start text-sm/6")}
      >
        {t.freeTools.all}
      </IntentLink>
    </>
  );
}
