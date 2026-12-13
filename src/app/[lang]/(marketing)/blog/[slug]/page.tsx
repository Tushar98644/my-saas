import type { Metadata } from "next";
import { Fragment } from "react";
import { notFound } from "next/navigation";
import { IntentLink } from "@/components/site/intent-link";
import { JsonLd } from "@/components/site/json-ld";
import { ROUTES } from "@/components/site/routes";
import { Icon } from "@/components/site-v2/icons";
import k from "@/components/site-v2/kit.module.css";
import { getLocalize } from "@/i18n/publish";
import { getFormat, getMessages } from "@/i18n/server";
import { appUrl } from "@/lib/env";
import { BLOG_ARTICLES, blogArticle, relatedArticles } from "@/lib/seo-pages/blog";
import { blogArticleJsonLd } from "@/lib/seo-pages/json-ld";
import { BLOG_INDEX_PAGE, blogArticlePage } from "@/lib/seo-pages/pages";
import { cn } from "@/lib/utils";
import { FaqList } from "../../_components/faq-list";
import { LegalContents } from "../../_components/legal-contents";
import { seoRelated } from "../../_components/seo-copy";
import {
  Breadcrumbs,
  H2_CLASSES,
  LINK_CLASSES,
  LinkCards,
  RelatedLinks,
} from "../../ats/_components/guide-parts";
import { ArticleBlock, InlineText, ToolCard, TopBlock } from "../_components/article-blocks";
import { ArticleMeta, articleCard, blogMetadata } from "../_components/blog-parts";
import a from "../_components/article.module.css";

export const dynamicParams = false;

// Every language: where the blog isn't published, blog/layout.tsx prerenders that language's 404.
export function generateStaticParams(): { slug: string }[] {
  return BLOG_ARTICLES.map(({ slug }) => ({ slug }));
}

type Props = { params: Promise<{ slug: string }> };

async function articleFor(params: Props["params"]) {
  const { slug } = await params;
  return blogArticle(slug) ?? notFound();
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const article = await articleFor(params);
  return blogMetadata(blogArticlePage(article), article);
}

const FAQ_ID = "questions";
const TOOLS_ID = "try-it";
// The same size as the article's own section headings (article.module.css .prose h2).
const ARTICLE_H2 =
  "scroll-mt-24 text-[26px]/[1.15] font-semibold tracking-[-0.03em] text-balance text-ink sm:text-[30px]/[1.15]";

export default async function BlogArticlePage({ params }: Props) {
  const article = await articleFor(params);
  const t = await getMessages("blog");
  const product = await getMessages("product");
  const seo = await getMessages("seo");
  const format = await getFormat();
  const href = await getLocalize();
  const page = blogArticlePage(article);
  const words = t.article;
  const related = relatedArticles(article);
  const contents = [
    ...article.sections.map(({ id, title }) => ({ id, title })),
    ...(article.faq.length ? [{ id: FAQ_ID, title: words.faqTitle }] : []),
    ...(article.tools.length ? [{ id: TOOLS_ID, title: words.toolsTitle }] : []),
  ];
  const faq = article.faq.map((item) => ({
    question: item.question,
    answer: <InlineText text={item.answer} />,
  }));
  return (
    <>
      <JsonLd data={blogArticleJsonLd(article, page.path, appUrl())} />
      <div className="container-page pt-8 sm:pt-12">
        <Breadcrumbs
          label={product.common.breadcrumb}
          crumbs={[
            { name: product.common.home, path: href(ROUTES.home) },
            { name: t.crumb, path: BLOG_INDEX_PAGE.path },
            { name: article.crumb, path: page.path },
          ]}
        />
        <header className="mx-auto mt-10 flex max-w-3xl flex-col items-center pb-14 text-center sm:mt-16 sm:pb-20">
          <p className={cn(k.eyebrow, "mb-6")}>{article.topic}</p>
          <h1 className="text-[34px]/[1.08] font-semibold tracking-[-0.035em] text-balance text-ink sm:text-[52px]/[1.04]">
            {article.title}
          </h1>
          <p className={cn(k.lead, "mt-6 max-w-[60ch]")}>
            <InlineText text={article.lead} />
          </p>
          <ArticleMeta article={article} words={words} format={format} className="mt-8" />
        </header>
      </div>

      <div className={cn(k.fr, k.top, k.xr, "lg:grid lg:grid-cols-[16rem_minmax(0,1fr)]")}>
        <div className="hidden border-r border-(--line) lg:block">
          <nav
            aria-label={words.contents}
            className="sticky top-16 max-h-[calc(100dvh-4rem)] overflow-y-auto py-14 pr-6 pl-(--px)"
          >
            <p className={cn(k.km, "pb-4")}>{words.contents}</p>
            <LegalContents entries={contents} />
          </nav>
        </div>

        <article className="min-w-0 px-(--px) pt-8 pb-20 sm:pb-24 lg:pt-14">
          <div className="max-w-[68ch]">
            <details className="group mb-10 border-y border-(--line) lg:hidden">
              <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 text-sm/6 font-medium text-ink [&::-webkit-details-marker]:hidden">
                {words.contents}
                <Icon
                  name="chevDown"
                  className="text-subtle transition-transform group-open:rotate-180"
                />
              </summary>
              <nav aria-label={words.contents} className="pb-4">
                <LegalContents entries={contents} />
              </nav>
            </details>

            {article.top ? <TopBlock top={article.top} t={words} /> : null}

            <div className={cn(a.prose, article.top && "mt-16 sm:mt-20")}>
              {article.sections.map((section) => (
                <Fragment key={section.id}>
                  <h2 id={section.id}>{section.title}</h2>
                  {section.blocks.map((block, index) => (
                    <ArticleBlock key={index} block={block} t={words} />
                  ))}
                </Fragment>
              ))}
            </div>

            {faq.length ? (
              <section aria-labelledby={FAQ_ID} className="mt-14 sm:mt-18">
                <h2 id={FAQ_ID} className={ARTICLE_H2}>
                  {words.faqTitle}
                </h2>
                <FaqList items={faq} className="mt-8" />
              </section>
            ) : null}

            {article.tools.length ? (
              <section aria-labelledby={TOOLS_ID} className="mt-14 sm:mt-18">
                <h2 id={TOOLS_ID} className={ARTICLE_H2}>
                  {words.toolsTitle}
                </h2>
                <ul role="list" className="mt-8 flex flex-col gap-3">
                  {article.tools.map((tool) => (
                    <li key={tool}>
                      <ToolCard id={tool} />
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </div>
        </article>
      </div>

      <div className="container-page py-24 sm:py-32">
        {related.length ? (
          <section aria-labelledby="related-title">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <h2 id="related-title" className={H2_CLASSES}>
                {words.relatedTitle}
              </h2>
              <IntentLink href={BLOG_INDEX_PAGE.path} className={cn(LINK_CLASSES, "text-sm/6")}>
                {t.index.allTitle}
              </IntentLink>
            </div>
            <LinkCards
              className="mt-10"
              cards={related.map((other) => articleCard(other, words, format))}
            />
          </section>
        ) : (
          <RelatedLinks
            title={words.relatedTitle}
            links={await seoRelated(product, seo, format, href, ["examples", "ats", "templates"])}
          />
        )}
      </div>
    </>
  );
}
