/** @jsxImportSource @/lean */
import { ROUTES } from "@/components/site/routes";
import { TOOL_ART } from "@/components/site/tool-art";
import { BRAND } from "@/config/brand";
import { DEFAULT_LOCALE, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import type { Format } from "@/i18n/intl";
import { loadMessages, type Messages } from "@/i18n/messages";
import type { Localize } from "@/i18n/pages";
import { appUrl } from "@/lib/env";
import {
  BLOG_ARTICLES,
  blogArticlesIn,
  readingMinutes,
  relatedArticles,
  type BlogArticle,
  type BlogBlock,
  type BlogTop,
  type Inline,
} from "@/content/blog";
import { inlineParts } from "@/content/blog/inline";
import { blogToolIn, toolPlan, type BlogToolId, type BlogToolWords } from "@/content/blog/tools";
import { blogArticleJsonLd } from "@/content/json-ld";
import {
  BLOG_INDEX_PAGE,
  blogArticlePage,
  blogIndexPage,
  calendarDateIn,
  type SeoPage,
} from "@/content/pages";
import { BLOG_FEED_PATH, blogPath } from "@/content/paths";
import type { LeanAssets } from "../assets";
import { Fragment, type Html } from "../jsx-runtime";
import { LOGO } from "@/lib/assets/logo";
import {
  ART,
  Contents,
  Crumbs,
  crumbsJsonLd,
  Em,
  FaqList,
  guideContext,
  Hero,
  leanFile,
  LinkRows,
  Panel,
  NextReads,
  relatedIn,
  renderGuide,
  toolDrawing,
  TwoColumns,
  type LinkRow,
  type Paint,
} from "./guide-parts";
import { Pills } from "./startup-parts";

type ArticleWords = Messages["blog"]["article"];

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

const TOPICS: Record<string, { paint: Paint; art: string }> = {
  Resumes: { paint: "blue", art: "resume-builder" },
  ATS: { paint: "blue", art: "ai-check" },
  Applications: { paint: "pink", art: "application-tracker" },
  Interviews: { paint: "pink", art: "interview-emails" },
  Startups: { paint: "iris", art: "who-is-hiring" },
  "Job search": { paint: "iris", art: "job-post-checker" },
};
const topicOf = ({ slug }: BlogArticle) =>
  TOPICS[BLOG_ARTICLES.find((english) => english.slug === slug)?.topic ?? ""] ??
  TOPICS["Job search"]!;

const updatedLine = (article: BlogArticle, words: ArticleWords, format: Format) =>
  fmt(words.updated, { date: calendarDateIn(format, article.updated) });

const readTime = (article: BlogArticle, words: ArticleWords, format: Format) =>
  fmt(words.readTime, { minutes: format.number(readingMinutes(article)) });

function articleRow(
  article: BlogArticle,
  words: ArticleWords,
  format: Format,
  href: Localize,
): LinkRow {
  return {
    href: href(blogPath(article.slug)),
    title: article.title,
    text: article.description,
    meta: readTime(article, words, format),
  };
}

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

function WithBlanks({ text }: { text: string }): Html {
  return (
    <Fragment>
      {text
        .split(/(\[[^\]]+\])/)
        .map((chunk) => (chunk.startsWith("[") ? <mark>{chunk}</mark> : chunk))}
    </Fragment>
  );
}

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
      <img {...toolDrawing(TOOL_ART[id])} alt="" loading="lazy" />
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
                <i>{index + 1}</i>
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
      <b>{article.topic}</b>
      <span>
        <img src={LOGO} alt="" width="24" height="24" />
        {fmt(words.byline, { brand: BRAND.name })}
      </span>
      <span aria-hidden="true">·</span>
      <time datetime={article.updated}>{updatedLine(article, words, format)}</time>
      <span aria-hidden="true">·</span>
      <span>{readTime(article, words, format)}</span>
    </div>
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
  const topic = topicOf(article);
  const main = (
    <div class="gu sj">
      <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />
      <Hero
        title={article.title}
        lead={<InlineText text={article.lead} href={href} />}
        art={toolDrawing(topic.art)}
      >
        <ArticleMeta article={article} words={words} format={format} />
      </Hero>

      <div class="ag">
        <article class="ar">
          <details class="td">
            <summary>{words.contents}</summary>
            <nav aria-label={words.contents}>
              <Contents entries={contents} />
            </nav>
          </details>

          {article.top ? <TopBlock top={article.top} w={w} /> : null}

          <div class="pr">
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
        </article>

        <aside>
          <nav aria-label={words.contents} class="pn">
            <p class="km">{words.contents}</p>
            <Contents entries={contents} />
          </nav>
          {article.tools.length ? (
            <Panel id={TOOLS_ID} title={words.toolsTitle} paint="blue">
              <LinkRows
                rows={article.tools.map((id) => {
                  const tool = blogToolIn(id, t.tools);
                  return {
                    href: href(tool.href),
                    title: tool.title,
                    text: tool.text,
                    meta: toolPlan(id),
                    art: TOOL_ART[id],
                  };
                })}
              />
            </Panel>
          ) : null}
        </aside>
      </div>

      {related.length ? (
        <Panel id="related-title" title={words.relatedTitle} paint={topic.paint}>
          <LinkRows
            columns={3}
            rows={related.map((other) => ({
              ...articleRow(other, words, format, href),
              meta: `${other.topic} · ${readTime(other, words, format)}`,
            }))}
          />
          <p>
            <a class="lk" href={href(BLOG_INDEX_PAGE.path)}>
              {t.index.allTitle}
            </a>
          </p>
        </Panel>
      ) : (
        <NextReads
          title={words.relatedTitle}
          links={await relatedIn(ctx, ["examples", "ats", "templates"])}
        />
      )}
    </div>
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
    scripts: [assets.scripts.blog],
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
  const [latest] = articles;
  const words = t.article;
  const w: Words = { t: words, tools: t.tools, href };
  const page = locale === DEFAULT_LOCALE ? BLOG_INDEX_PAGE : blogIndexPage(t.meta, articles);
  const crumbs = [
    { name: product.common.home, path: href(ROUTES.home) },
    { name: t.crumb, path: href(BLOG_INDEX_PAGE.path) },
  ];
  const topics = [...new Set(articles.map((article) => article.topic))].map((topic, index) => ({
    id: `topic-${index + 1}`,
    topic,
    articles: articles.filter((article) => article.topic === topic),
  }));
  const main = (
    <div class="gu sj">
      <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />
      <Hero
        title={
          <Fragment>
            {t.index.title} <Em>{t.index.titleEm}</Em>
          </Fragment>
        }
        lead={t.index.intro}
        art={ART.board}
      >
        <Pills
          label={t.index.allTitle}
          pills={[
            { label: t.index.eyebrow, count: articles.length, href: "#all-title" },
            ...topics.map(({ id, topic, articles: { length } }) => ({
              label: topic,
              count: length,
              href: `#${id}`,
            })),
          ].map((pill, index) => ({
            ...pill,
            count: format.number(pill.count),
            on: index === 0,
          }))}
        />
      </Hero>
      {latest ? (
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
      ) : null}
      <section aria-labelledby="all-title">
        <h2 id="all-title">{t.index.allTitle}</h2>
        <TwoColumns
          cards={topics.map(({ id, topic, articles: list }) => ({
            rows: list.length,
            card: (
              <Panel id={id} title={topic} paint={topicOf(list[0]!).paint} under>
                <LinkRows rows={list.map((article) => articleRow(article, words, format, href))} />
              </Panel>
            ),
          }))}
        />
      </section>
      <NextReads
        title={t.index.moreTitle}
        links={await relatedIn(ctx, ["examples", "ats", "templates"])}
      />
      {locale === DEFAULT_LOCALE ? (
        <p class="fd">
          <a href={BLOG_FEED_PATH}>{t.index.feed}</a>
        </p>
      ) : null}
    </div>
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
