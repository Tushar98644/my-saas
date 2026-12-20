/** @jsxImportSource @/lean */
// The 404 of a lean page printed at request time (an unknown company, or a language that doesn't publish the page),
// with the words and links of the App Router's not-found page (components/site/not-found-page.tsx). Never indexed.
import { ROUTES } from "@/components/site/routes";
import type { Locale } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import { publishedPages } from "@/i18n/publish";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment } from "../jsx-runtime";
import { keptLinks } from "@/lib/seo-pages/kept";
import { Document, shellWords } from "../shell";

export async function renderNotFound(
  locale: Locale,
  route: string,
  assets: LeanAssets,
): Promise<string> {
  const [site, words, published] = await Promise.all([
    loadMessages(locale, "site"),
    shellWords(locale),
    publishedPages(locale),
  ]);
  const href = keptLinks(locale, published);
  // No canonical or languages: this address is no page in any language.
  const metadata = await withRootMetadata(locale, {
    title: site.notFound.title,
    robots: { index: false, follow: true },
  });
  const main = (
    <Fragment>
      <div class="nf">
        <img src={assets.otto.worried ?? ""} alt={site.notFound.otto} width="160" height="160" />
        <h1>{site.notFound.title}</h1>
        <p>{site.notFound.text}</p>
        <div>
          <a class="b p" href={ROUTES.studio}>
            {site.checkMyResume}
          </a>
          <a class="b g" href={href(ROUTES.home)}>
            {site.notFound.home}
          </a>
        </div>
      </div>
    </Fragment>
  );
  return Document({
    locale,
    head: headTags({ meta: metadata, assets }),
    route,
    words,
    // No languages: a 404's address isn't a page in any language.
    languages: [],
    children: main,
  });
}
