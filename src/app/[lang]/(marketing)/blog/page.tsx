import type { Metadata } from "next";
import { IntentLink } from "@/components/site/intent-link";
import { ROUTES } from "@/components/site/routes";
import { Icon } from "@/components/site-v2/icons";
import k from "@/components/site-v2/kit.module.css";
import { getLocalize } from "@/i18n/publish";
import { getFormat, getMessages } from "@/i18n/server";
import { BLOG_ARTICLES } from "@/lib/seo-pages/blog";
import { BLOG_INDEX_PAGE } from "@/lib/seo-pages/pages";
import { BLOG_FEED_PATH, blogPath } from "@/lib/seo-pages/paths";
import { cn } from "@/lib/utils";
import { displayItalic } from "../_components/display-italic";
import { FrameGap, Frames } from "../_components/section";
import { seoRelated } from "../_components/seo-copy";
import {
  Breadcrumbs,
  H2_CLASSES,
  LinkCards,
  PageIntro,
  RelatedLinks,
} from "../ats/_components/guide-parts";
import { TopPreview } from "./_components/article-blocks";
import { articleCard, blogMetadata, readTime, updatedLine } from "./_components/blog-parts";

export async function generateMetadata(): Promise<Metadata> {
  return blogMetadata(BLOG_INDEX_PAGE);
}

export default async function BlogIndexPage() {
  const t = await getMessages("blog");
  const product = await getMessages("product");
  const seo = await getMessages("seo");
  const format = await getFormat();
  const href = await getLocalize();
  const [latest, ...rest] = BLOG_ARTICLES;
  const words = t.article;
  return (
    <>
      <div className="container-page pt-8 pb-16 sm:pt-12 sm:pb-20">
        <Breadcrumbs
          label={product.common.breadcrumb}
          crumbs={[
            { name: product.common.home, path: href(ROUTES.home) },
            { name: t.crumb, path: BLOG_INDEX_PAGE.path },
          ]}
        />
        <PageIntro
          eyebrow={t.index.eyebrow}
          title={
            <>
              {t.index.title} <em className={displayItalic.className}>{t.index.titleEm}</em>
            </>
          }
        >
          <p>{t.index.intro}</p>
        </PageIntro>
      </div>

      <Frames>
        {latest ? (
          <section aria-labelledby="latest-title" className={cn(k.fr, k.top, k.xr)}>
            <IntentLink
              href={blogPath(latest.slug)}
              className={cn(k.cl, "group grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]")}
            >
              <div className={cn(k.gc, "justify-center")}>
                <p className={k.eyebrow}>{`${t.index.latest} · ${latest.topic}`}</p>
                <h2
                  id="latest-title"
                  className="mt-5 text-[28px]/[1.12] font-semibold tracking-[-0.03em] text-balance text-ink sm:text-[36px]/[1.08]"
                >
                  {latest.title}
                </h2>
                <p className={cn(k.body, "mt-4 max-w-[52ch] text-base/7")}>{latest.description}</p>
                <p className={cn(k.note, "mt-6")}>
                  {`${updatedLine(latest, words, format)} · ${readTime(latest, words, format)}`}
                </p>
                <span className="mt-8 inline-flex items-center gap-1.5 text-[15px]/6 font-medium text-(--accent-ink)">
                  {t.index.read}
                  <Icon name="arrow" className="transition-transform group-hover:translate-x-0.5" />
                </span>
              </div>
              {latest.top ? (
                <div className="border-t border-(--line) p-4 sm:p-8 lg:border-t-0 lg:border-l">
                  <TopPreview top={latest.top} t={words} />
                </div>
              ) : null}
            </IntentLink>
          </section>
        ) : null}

        <FrameGap />
      </Frames>

      <div className="container-page py-24 sm:py-32">
        {rest.length ? (
          <section aria-labelledby="all-title" className="mb-24 sm:mb-32">
            <h2 id="all-title" className={H2_CLASSES}>
              {t.index.allTitle}
            </h2>
            <LinkCards
              className="mt-10"
              cards={rest.map((article) => articleCard(article, words, format))}
            />
          </section>
        ) : null}
        <RelatedLinks
          title={t.index.moreTitle}
          links={await seoRelated(product, seo, format, href, ["examples", "ats", "templates"])}
        />
        <p className="mt-10 text-sm/6 text-subtle">
          <a
            href={BLOG_FEED_PATH}
            className="inline-flex min-h-11 items-center rounded-sm underline decoration-(--line-2) underline-offset-4 transition-colors hover:text-ink hover:decoration-ink"
          >
            {t.index.feed}
          </a>
        </p>
      </div>
    </>
  );
}
