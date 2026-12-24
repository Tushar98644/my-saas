/** @jsxImportSource @/lean */
import { ROUTES } from "@/components/site/routes";
import type { Locale } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import { publishedPages } from "@/i18n/publish";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment } from "../jsx-runtime";
import { keptLinks } from "@/content/kept";
import { Document, shellWords } from "../shell";
import { jobRelated, NextPages } from "./list-parts";

export async function renderNotFound(
  locale: Locale,
  route: string,
  assets: LeanAssets,
  said?: { title: string; text: string; link: { label: string; path: string } },
): Promise<string> {
  const [site, t, words, published] = await Promise.all([
    loadMessages(locale, "site"),
    loadMessages(locale, "jobPages"),
    shellWords(locale),
    publishedPages(locale),
  ]);
  const href = keptLinks(locale, published);
  // No canonical or languages: this address is no page in any language.
  const metadata = await withRootMetadata(locale, {
    title: said?.title ?? site.notFound.title,
    robots: { index: false, follow: true },
  });
  const main = (
    <Fragment>
      <div class="nf">
        <img src={assets.otto.worried ?? ""} alt={site.notFound.otto} width="160" height="160" />
        <h1>{said?.title ?? site.notFound.title}</h1>
        <p>{said?.text ?? site.notFound.text}</p>
        <div>
          <a class="b p" href={said ? href(said.link.path) : ROUTES.studio}>
            {said?.link.label ?? site.checkMyResume}
          </a>
          <a class="b g" href={href(ROUTES.home)}>
            {site.notFound.home}
          </a>
        </div>
      </div>
      <div class="co sj">
        <NextPages
          title={t.related.title}
          links={jobRelated(t, href, ["startupJobs", "companies", "jobMatch"])}
        />
      </div>
    </Fragment>
  );
  return Document({
    locale,
    head: headTags({ meta: metadata, assets }),
    route,
    words,
    languages: [],
    children: main,
  });
}
