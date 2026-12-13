/** @jsxImportSource @/lean */
// The blog (/blog and one page per article) as plain HTML, as the App Router pages printed them, written to
// public/_l/p by scripts/lean-build.ts (docs/page-weight/REPORT.md 5, wave 5). In English and every language with
// translated articles (docs/blog-translation.md), each listing only its own; the RSS feed (src/app/blog/rss.xml) is
// English only, so only English pages link it.
import { ROUTES } from "@/components/site/routes";
import { BRAND } from "@/config/brand";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import type { Format } from "@/i18n/intl";
import { loadMessages, type Messages } from "@/i18n/messages";
import type { Localize } from "@/i18n/pages";
import { appUrl } from "@/lib/env";
import {
  blogArticlesIn,
  readingMinutes,
  relatedArticles,
  type BlogArticle,
  type BlogBlock,
  type BlogTop,
  type Inline,
} from "@/lib/seo-pages/blog";
import { inlineParts } from "@/lib/seo-pages/blog/inline";
import {
  blogToolIn,
  toolPlan,
  type BlogToolId,
  type BlogToolWords,
} from "@/lib/seo-pages/blog/tools";
import { blogArticleJsonLd } from "@/lib/seo-pages/json-ld";
import {
  BLOG_INDEX_PAGE,
  blogArticlePage,
  blogIndexPage,
  calendarDateIn,
  type SeoPage,
} from "@/lib/seo-pages/pages";
import { BLOG_FEED_PATH, blogPath } from "@/lib/seo-pages/paths";
import type { LeanAssets } from "../assets";
import { Fragment, type Child, type Html } from "../jsx-runtime";
import { LOGO_SRC } from "../shell";
import {
  Crumbs,
  crumbsJsonLd,
  Em,
  FaqList,
  guideContext,
  guideScripts,
  Intro,
  leanFile,
  LinkCards,
  Related,
  relatedIn,
  renderGuide,
  type LinkCard,
} from "./guide-parts";

type ArticleWords = Messages["blog"]["article"];

// What every part of a page reads: the article words, the tool cards' words, and where links go in this language.
type Words = { t: ArticleWords; tools: BlogToolWords; href: Localize };

const INDEX_ROUTE = BLOG_INDEX_PAGE.path;
const ARTICLE_ROUTE = `${BLOG_INDEX_PAGE.path}/[slug]`;
const FAQ_ID = "questions";
const TOOLS_ID = "try-it";

export function blogIndexFile(locale: Locale): string {
  return leanFile(locale, "blog");
}

export function blogArticleFile(locale: Locale, slug: string): string {
  return leanFile(locale, `blog/${slug}`);
}

// English pages link the (English) feed; an article also says when it was written and by whom (blog-parts.tsx).
function blogMeta(locale: Locale, page: SeoPage, article?: BlogArticle) {
  return {
    title: page.title,
    absoluteTitle: page.absoluteTitle,
    description: page.description,
    path: page.path,
    ...(locale === DEFAULT_LOCALE ? { feeds: { "application/rss+xml": BLOG_FEED_PATH } } : {}),
    ...(article
      ? {
          article: {
            publishedTime: article.published,
            modifiedTime: article.updated,
            authors: [article.author],
            section: article.topic,
          },
        }
      : {}),
  };
}

const updatedLine = (article: BlogArticle, words: ArticleWords, format: Format) =>
  fmt(words.updated, { date: calendarDateIn(format, article.updated) });

const readTime = (article: BlogArticle, words: ArticleWords, format: Format) =>
  fmt(words.readTime, { minutes: format.number(readingMinutes(article)) });

function articleCard(
  article: BlogArticle,
  words: ArticleWords,
  format: Format,
  href: Localize,
): LinkCard {
  return {
    href: href(blogPath(article.slug)),
    title: article.title,
    text: article.description,
    meta: `${article.topic} · ${readTime(article, words, format)}`,
  };
}

// An article's inline text: plain words, bold words, and links (ours in place, in this language; others in a new tab).
function InlineText({ text, href }: { text: Inline; href: Localize }): Html {
  return (
    <Fragment>
      {inlineParts(text).map((part) => {
        if (part.kind === "strong") return <strong>{part.text}</strong>;
        if (part.kind === "text") return part.text;
        return part.href.startsWith("/") ? (
          <a href={href(part.href)}>{part.text}</a>
        ) : (
          <a href={part.href} target="_blank" rel="noopener noreferrer">
            {part.text}
          </a>
        );
      })}
    </Fragment>
  );
}

// A template's [blanks], marked so they stand out from the words around them.
function WithBlanks({ text }: { text: string }): Html {
  return (
    <Fragment>
      {text
        .split(/(\[[^\]]+\])/)
        .map((chunk) => (chunk.startsWith("[") ? <mark>{chunk}</mark> : chunk))}
    </Fragment>
  );
}

// One of Otto's tools as a card in the flow of the text: its name, plan, what it does and a link.
function ToolCard({ id, text, w }: { id: BlogToolId; text?: Inline; w: Words }): Html {
  const tool = blogToolIn(id, w.tools);
  return (
    <a class="tk" href={w.href(tool.href)}>
      <span>
        <span>
          <b>{tool.title}</b>
          <small>{toolPlan(id)}</small>
        </span>
        <span>{text ? <InlineText text={text} href={w.href} /> : tool.text}</span>
      </span>
    </a>
  );
}

function ArticleBlock({ block, w }: { block: BlogBlock; w: Words }): Html {
  const { t, href } = w;
  switch (block.type) {
    case "p":
      return (
        <p>
          <InlineText text={block.text} href={href} />
        </p>
      );
    case "ul":
      return (
        <ul>
          {block.items.map((item) => (
            <li>
              <InlineText text={item} href={href} />
            </li>
          ))}
        </ul>
      );
    case "ol":
      return (
        <ol>
          {block.items.map((item) => (
            <li>
              <InlineText text={item} href={href} />
            </li>
          ))}
        </ol>
      );
    case "table":
      return (
        <div class="tw">
          <table>
            <caption>{block.caption}</caption>
            <thead>
              <tr>
                {block.head.map((cell) => (
                  <th scope="col">{cell}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row) => (
                <tr>
                  {row.map((cell) => (
                    <td>
                      <InlineText text={cell} href={href} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
    case "example":
      return (
        <figure>
          <p class="km">{`${t.example} · ${block.title}`}</p>
          <p>{block.context}</p>
          <blockquote>
            <p>{`“${block.text}”`}</p>
          </blockquote>
          <figcaption>
            <b>{`${t.why}: `}</b>
            <InlineText text={block.why} href={href} />
          </figcaption>
        </figure>
      );
    case "note":
      return (
        <p class="nt">
          <InlineText text={block.text} href={href} />
        </p>
      );
    case "tool":
      return <ToolCard id={block.tool} text={block.text} w={w} />;
  }
}

// A glimpse of an article's top block on its card; the card's link already names the article.
function TopPreview({ top, w }: { top: BlogTop; w: Words }): Html {
  const { t } = w;
  const lines =
    top.kind === "template"
      ? top.parts.map((part) => ({ label: part.label, text: part.text }))
      : top.kind === "checklist"
        ? top.items.map((item, index) => ({ label: String(index + 1), text: item }))
        : [
            {
              label: blogToolIn(top.tool, w.tools).title,
              text: blogToolIn(top.tool, w.tools).text,
            },
          ];
  return (
    <div aria-hidden="true" class="tp">
      <p>{top.kind === "checklist" ? t.checklist : t.top}</p>
      <ol>
        {lines.slice(0, 3).map((line) => (
          <li>
            <b>{line.label}</b>
            <span>
              <WithBlanks text={line.text} />
            </span>
          </li>
        ))}
      </ol>
    </div>
  );
}

// The useful thing at the top of an article: a template or checklist to copy, or a tool to open.
function TopBlock({ top, w }: { top: BlogTop; w: Words }): Html {
  const { t, href } = w;
  if (top.kind === "tool") {
    return (
      <section aria-labelledby="top-title" class="tb tt">
        <h2 id="top-title">{top.title}</h2>
        <p>
          <InlineText text={top.intro} href={href} />
        </p>
        <ToolCard id={top.tool} w={w} />
      </section>
    );
  }
  return (
    <section aria-labelledby="top-title" class="tb">
      <div>
        <div>
          <p>{top.kind === "template" ? t.top : t.checklist}</p>
          <h2 id="top-title">{top.title}</h2>
          <p>
            <InlineText text={top.intro} href={href} />
          </p>
        </div>
        <button
          type="button"
          class="b g"
          data-d={t.copied}
          data-f={t.copyFailed}
          data-h={t.copyFailedHint}
        >
          <span aria-live="polite">{t.copy}</span>
        </button>
      </div>
      {top.kind === "template" ? (
        <ol role="list">
          {top.parts.map((part, index) => (
            <li>
              <div>
                <i>{String(index + 1).padStart(2, "0")}</i>
                <b>{part.label}</b>
                <span>{part.hint}</span>
              </div>
              <p>
                <WithBlanks text={part.text} />
              </p>
            </li>
          ))}
        </ol>
      ) : (
        <ul role="list">
          {top.items.map((item) => (
            <li>{item}</li>
          ))}
        </ul>
      )}
    </section>
  );
}

// The byline: who wrote it, when it last changed and how long it takes to read.
function ArticleMeta({
  article,
  words,
  format,
}: {
  article: BlogArticle;
  words: ArticleWords;
  format: Format;
}): Html {
  return (
    <div class="am">
      <span>
        <img src={LOGO_SRC} alt="" width="24" height="24" />
        {fmt(words.byline, { brand: BRAND.name })}
      </span>
      <span aria-hidden="true">·</span>
      <time datetime={article.updated}>{updatedLine(article, words, format)}</time>
      <span aria-hidden="true">·</span>
      <span>{readTime(article, words, format)}</span>
    </div>
  );
}

function Contents({ entries }: { entries: readonly { id: string; title: string }[] }): Html {
  return (
    <ol role="list" class="tc">
      {entries.map((entry) => (
        <li>
          <a href={`#${entry.id}`}>{entry.title}</a>
        </li>
      ))}
    </ol>
  );
}

export async function renderBlogArticle(
  locale: Locale,
  article: BlogArticle,
  assets: LeanAssets,
): Promise<string> {
  const [ctx, t, articles] = await Promise.all([
    guideContext(locale),
    loadMessages(locale, "blog"),
    blogArticlesIn(locale),
  ]);
  const { format, href, product } = ctx;
  const page = blogArticlePage(article);
  const words = t.article;
  const w: Words = { t: words, tools: t.tools, href };
  const related = relatedArticles(article, 3, articles);
  const contents = [
    ...article.sections.map(({ id, title }) => ({ id, title })),
    ...(article.faq.length ? [{ id: FAQ_ID, title: words.faqTitle }] : []),
    ...(article.tools.length ? [{ id: TOOLS_ID, title: words.toolsTitle }] : []),
  ];
  const crumbs = [
    { name: product.common.home, path: href(ROUTES.home) },
    { name: t.crumb, path: href(BLOG_INDEX_PAGE.path) },
    { name: article.crumb, path: href(page.path) },
  ];
  const main = (
    <Fragment>
      <div class="gu bh">
        <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />
        <header class="ah">
          <p>{article.topic}</p>
          <h1>{article.title}</h1>
          <p>
            <InlineText text={article.lead} href={href} />
          </p>
          <ArticleMeta article={article} words={words} format={format} />
        </header>
      </div>

      <div class="af">
        <div>
          <nav aria-label={words.contents}>
            <p class="km">{words.contents}</p>
            <Contents entries={contents} />
          </nav>
        </div>
        <article>
          <div>
            <details class="td">
              <summary>{words.contents}</summary>
              <nav aria-label={words.contents}>
                <Contents entries={contents} />
              </nav>
            </details>

            {article.top ? <TopBlock top={article.top} w={w} /> : null}

            <div class={article.top ? "pr pt" : "pr"}>
              {article.sections.map((section) => (
                <Fragment>
                  <h2 id={section.id}>{section.title}</h2>
                  {section.blocks.map((block) => (
                    <ArticleBlock block={block} w={w} />
                  ))}
                </Fragment>
              ))}
            </div>

            {article.faq.length ? (
              <section aria-labelledby={FAQ_ID} class="ax">
                <h2 id={FAQ_ID}>{words.faqTitle}</h2>
                <FaqList
                  items={article.faq.map((item) => ({
                    question: item.question,
                    answer: <InlineText text={item.answer} href={href} />,
                  }))}
                />
              </section>
            ) : null}

            {article.tools.length ? (
              <section aria-labelledby={TOOLS_ID} class="ax">
                <h2 id={TOOLS_ID}>{words.toolsTitle}</h2>
                <ul role="list">
                  {article.tools.map((tool) => (
                    <li>
                      <ToolCard id={tool} w={w} />
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        </article>
      </div>

      <div class="gu bt">
        {related.length ? (
          <section aria-labelledby="related-title">
            <div class="rh">
              <h2 id="related-title">{words.relatedTitle}</h2>
              <a class="lk" href={href(BLOG_INDEX_PAGE.path)}>
                {t.index.allTitle}
              </a>
            </div>
            <LinkCards cards={related.map((other) => articleCard(other, words, format, href))} />
          </section>
        ) : (
          <Related
            title={words.relatedTitle}
            links={await relatedIn(ctx, ["examples", "ats", "templates"])}
          />
        )}
      </div>
    </Fragment>
  );
  return renderGuide({
    ctx,
    meta: blogMeta(locale, page, article),
    route: ARTICLE_ROUTE,
    assets,
    jsonLd: [
      blogArticleJsonLd(article, href(page.path), appUrl(), locale),
      crumbsJsonLd(crumbs, locale),
    ],
    scripts: [guideScripts(assets).blog],
    main,
  });
}

export async function renderBlogIndex(locale: Locale, assets: LeanAssets): Promise<string> {
  const [ctx, t, articles] = await Promise.all([
    guideContext(locale),
    loadMessages(locale, "blog"),
    blogArticlesIn(locale),
  ]);
  const { format, href, product } = ctx;
  const [latest, ...rest] = articles;
  const words = t.article;
  const w: Words = { t: words, tools: t.tools, href };
  const page = locale === DEFAULT_LOCALE ? BLOG_INDEX_PAGE : blogIndexPage(t.meta, articles);
  const crumbs = [
    { name: product.common.home, path: href(ROUTES.home) },
    { name: t.crumb, path: href(BLOG_INDEX_PAGE.path) },
  ];
  const latestBlock: Child = latest ? (
    <section aria-labelledby="latest-title" class="bf">
      <a href={href(blogPath(latest.slug))}>
        <div>
          <p>{`${t.index.latest} · ${latest.topic}`}</p>
          <h2 id="latest-title">{latest.title}</h2>
          <p>{latest.description}</p>
          <p>{`${updatedLine(latest, words, format)} · ${readTime(latest, words, format)}`}</p>
          <span>{t.index.read}</span>
        </div>
        {latest.top ? (
          <div>
            <TopPreview top={latest.top} w={w} />
          </div>
        ) : null}
      </a>
    </section>
  ) : null;
  const main = (
    <Fragment>
      <div class="gu bi">
        <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />
        <Intro
          eyebrow={t.index.eyebrow}
          title={
            <Fragment>
              {t.index.title} <Em>{t.index.titleEm}</Em>
            </Fragment>
          }
          lead={[t.index.intro]}
        />
      </div>
      <div class="w">
        {latestBlock}
        <div aria-hidden="true" class="bg"></div>
      </div>
      <div class="gu bt">
        {rest.length ? (
          <section aria-labelledby="all-title" class="ba">
            <h2 id="all-title">{t.index.allTitle}</h2>
            <LinkCards cards={rest.map((article) => articleCard(article, words, format, href))} />
          </section>
        ) : null}
        <Related
          title={t.index.moreTitle}
          links={await relatedIn(ctx, ["examples", "ats", "templates"])}
        />
        {locale === DEFAULT_LOCALE ? (
          <p class="fd">
            <a href={BLOG_FEED_PATH}>{t.index.feed}</a>
          </p>
        ) : null}
      </div>
    </Fragment>
  );
  return renderGuide({
    ctx,
    meta: blogMeta(locale, page),
    route: INDEX_ROUTE,
    assets,
    jsonLd: [crumbsJsonLd(crumbs, locale)],
    main,
  });
}
