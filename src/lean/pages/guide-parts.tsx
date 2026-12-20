/** @jsxImportSource @/lean */
// The guide pages' shared parts (resume examples, blog, compare and ATS guides: waves 4-6 of
// docs/page-weight/REPORT.md), as the App Router's ats/_components/guide-parts.tsx drew them, in plain HTML with the
// short classes of src/lean/site.css. Every page here is a file written by scripts/lean-build.ts.
import type { Metadata } from "next";
import type { ToolFrame } from "@/components/site-v2/tool-art";
import { pageMetadata, type PageMetadataOptions } from "@/components/site/page-metadata";
import { ROUTES } from "@/components/site/routes";
import { PLANS } from "@/config/plans";
import { localeSegment, type Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { formatFor, type Format } from "@/i18n/intl";
import { loadMessages, type Messages } from "@/i18n/messages";
import { localizedPath, type Localize } from "@/i18n/pages";
import { isPublished, publishedLocales, publishedPages } from "@/i18n/publish";
import { RICH_TAGS, type RichTag } from "@/i18n/rich";
import type { MessageValue } from "@/i18n/types";
import { keptLinks } from "@/lib/seo-pages/kept";
import { appUrl } from "@/lib/env";
import { breadcrumbJsonLd, type Crumb } from "@/lib/seo-pages/json-ld";
import { RELATED, type RelatedLink } from "@/lib/seo-pages/pages";
import { SEO_PATHS } from "@/lib/seo-pages/paths";
import {
  relatedLinks,
  type ProductMessages,
} from "../../app/[lang]/(marketing)/_components/product-copy";
import type { GuideAssets, LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment, type Child, type Html } from "../jsx-runtime";
import { Document, shellWords, type PageLanguage } from "../shell";
import { ToolArt } from "../tool-parts";

// The words every guide page reads, in its language, and where its links go.
export type GuideContext = {
  locale: Locale;
  format: Format;
  href: Localize;
  product: ProductMessages;
  seo: Messages["seo"];
};

export async function guideContext(locale: Locale): Promise<GuideContext> {
  const [product, seo, published] = await Promise.all([
    loadMessages(locale, "product"),
    loadMessages(locale, "seo"),
    publishedPages(locale),
  ]);
  return { locale, format: formatFor(locale), href: keptLinks(locale, published), product, seo };
}

// The App Router route a page replaced, as routeTemplate() named it for analytics: /[lang] in front off English.
function routeIn(locale: Locale, route: string): string {
  return locale === "en" ? route : `/[lang]${route}`;
}

// Where scripts/lean-build.ts writes a page, under public/: next.config.ts rewrites the address onto it.
export function leanFile(locale: Locale, name: string): string {
  return `_l/p/${localeSegment(locale)}/${name}.html`;
}

// The guide pages' own scripts, built by scripts/lean-build.ts beside the shared one.
export function guideScripts(assets: LeanAssets): GuideAssets {
  if (!assets.guides) throw new Error("lean guide scripts missing: build the assets first");
  return assets.guides;
}

// <b> and <link> in a message as markup, as src/i18n/rich.tsx reads them: tags first, then {values} in each piece,
// so a value can never add one. A tag with no renderer keeps its words (<b> stays bold).
export type LeanTags = Partial<Record<RichTag, (chunk: string, index: number) => Child>>;
const TAG = new RegExp(`<(${RICH_TAGS.join("|")})>([\\s\\S]*?)<\\/\\1>`, "g");

export function rich(
  template: string,
  tags: LeanTags = {},
  values?: Record<string, MessageValue>,
): Html {
  const fill = (text: string) => (values ? fmt(text, values) : text);
  const parts: Child[] = [];
  const seen: Partial<Record<RichTag, number>> = {};
  let last = 0;
  for (const match of template.matchAll(TAG)) {
    const [whole, tag, inner = ""] = match;
    const name = tag as RichTag;
    const index = seen[name] ?? 0;
    seen[name] = index + 1;
    parts.push(fill(template.slice(last, match.index)));
    const render =
      tags[name] ??
      (name === "b" ? (chunk: string) => <strong>{chunk}</strong> : (chunk: string) => chunk);
    parts.push(render(fill(inner), index));
    last = match.index + whole.length;
  }
  parts.push(fill(template.slice(last)));
  return <Fragment>{parts}</Fragment>;
}

// A text link in running prose (TextLink, LINK_CLASSES): .gu styles every <a> in a paragraph the same way.
export function textLink(href: string) {
  return function TextLink(chunk: string) {
    return <a href={href}>{chunk}</a>;
  };
}

// RELATED in this language (seo-copy.ts seoRelated), without pages this language doesn't publish.
export type SeoRelatedKey = "builder" | "pricing" | keyof ProductMessages["related"];

export async function relatedIn(
  ctx: GuideContext,
  keys: readonly SeoRelatedKey[],
): Promise<RelatedLink[]> {
  const shown = await Promise.all(keys.map((key) => isPublished(ctx.locale, RELATED[key].href)));
  const plans = { free: PLANS.free.name, pro: PLANS.pro.name };
  return keys
    .filter((_, index) => shown[index])
    .map((key) =>
      key === "builder" || key === "pricing"
        ? {
            href: ctx.href(RELATED[key].href),
            title: ctx.seo.related[key].title,
            text: fmt(ctx.seo.related[key].text, plans),
          }
        : relatedLinks(ctx.product.related, ctx.format, ctx.href, [key])[0]!,
    );
}

// The breadcrumb trail (Breadcrumbs, centred): links, then the page itself. Its JSON-LD goes in the head.
export function Crumbs({
  label,
  crumbs,
  back,
}: {
  label: string;
  crumbs: readonly Crumb[];
  // A tool's way back to Tools, shown before the page's own name.
  back?: ToolFrame["back"];
}): Html {
  return (
    <nav aria-label={label}>
      <ol class="bc">
        {crumbs.map((crumb, index) => (
          <Fragment>
            {back && index === crumbs.length - 1 ? (
              <li>
                <a data-tool-back href={back.href}>
                  {back.label}
                </a>
              </li>
            ) : null}
            <li>
              {index === crumbs.length - 1 ? (
                <span aria-current="page">{crumb.name}</span>
              ) : (
                <a href={crumb.path}>{crumb.name}</a>
              )}
            </li>
          </Fragment>
        ))}
      </ol>
    </nav>
  );
}

export const crumbsJsonLd = (crumbs: readonly Crumb[], locale?: Locale) =>
  breadcrumbJsonLd(crumbs, appUrl(), locale);

// A page's title block (PageIntro): eyebrow, h1, then the lead and any smaller line under it; a tool's has its art.
export function Intro({
  eyebrow,
  title,
  lead = [],
  art,
}: {
  eyebrow: string;
  title: Child;
  lead?: readonly Child[];
  art?: string;
}): Html {
  return (
    <header class="ph">
      <p>{eyebrow}</p>
      <h1>{title}</h1>
      {lead.map((line) => (
        <p>{line}</p>
      ))}
      {art ? <ToolArt art={art} /> : null}
    </header>
  );
}

// A heading's stressed phrase, in the same ink (display-italic.ts).
export const Em = ({ children }: { children?: Child }) => <em class="display-em">{children}</em>;

// A hairline between a page's major parts (Band); "t" sits it closer under the title.
export function Band({ near = false }: { near?: boolean }): Html {
  return <div aria-hidden="true" class={near ? "bd t" : "bd"}></div>;
}

export type LinkCard = { href: string; title: string; text?: string; meta?: string };

// One white card of cells, each one link: the title with an arrow, its text, then an optional small note.
export function LinkCards({ cards }: { cards: readonly LinkCard[] }): Html {
  return (
    <ul role="list" class="lc">
      {cards.map((card) => (
        <li>
          <a href={card.href}>
            <b>{card.title}</b>
            {card.text ? <span>{card.text}</span> : null}
            {card.meta ? <small>{card.meta}</small> : null}
          </a>
        </li>
      ))}
    </ul>
  );
}

// The match check (primary, with its arrow) and the resume check (ghost), large (CheckButtons).
function CheckButtons({ ctx }: { ctx: GuideContext }): Html {
  const labels = ctx.product.common.checkButtons;
  return (
    <div class="cb">
      <a class="b p l" href={ctx.href(SEO_PATHS.jobMatch)}>
        {labels.match}
      </a>
      <a class="b g l" href={ctx.href(ROUTES.studio)}>
        {labels.check}
      </a>
    </div>
  );
}

// The closing panel with both checks (CheckCta).
export function CheckCta({
  ctx,
  title,
  text,
}: {
  ctx: GuideContext;
  title: string;
  text: string;
}): Html {
  return (
    <section aria-labelledby="check-cta-title" class="ck">
      <h2 id="check-cta-title">{title}</h2>
      <p>{text}</p>
      <CheckButtons ctx={ctx} />
    </section>
  );
}

// Related pages (RelatedLinks): title and line on the left, an arrow on the right.
export function Related({ title, links }: { title: string; links: readonly RelatedLink[] }): Html {
  return (
    <section aria-labelledby="related-title" class="rl">
      <h2 id="related-title">{title}</h2>
      <ul role="list">
        {links.map((link) => (
          <li>
            <a href={link.href}>
              <b>{link.title}</b>
              <span>{link.text}</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export type LeanNote = { title: string; text: Child };

// Short notes in hairline rows (NoteRows): the title on the left, the text on the right from sm up.
export function NoteRows({ notes }: { notes: readonly LeanNote[] }): Html {
  return (
    <ul role="list" class="nr">
      {notes.map((note) => (
        <li>
          <h3>{note.title}</h3>
          <p>{note.text}</p>
        </li>
      ))}
    </ul>
  );
}

export type LeanFaq = { question: string; answer: Child };

// Questions that open in place (FaqList), the plus turning to a cross.
export function FaqList({ items }: { items: readonly LeanFaq[] }): Html {
  return (
    <div class="fq">
      {items.map((item) => (
        <details>
          <summary>{item.question}</summary>
          <p>{item.answer}</p>
        </details>
      ))}
    </div>
  );
}

// A link to another site (ExternalLink): a new tab, the arrow up and right, and a hidden "(opens in a new tab)".
export function External({
  href,
  newTab,
  children,
}: {
  href: string;
  newTab: string;
  children?: Child;
}): Html {
  return (
    <a class="x" href={href} target="_blank" rel="noopener noreferrer">
      {children}
      <span class="sr"> {newTab}</span>
    </a>
  );
}

// A whole guide page: the root metadata under the page's own, its JSON-LD and scripts in the head, and the footer's
// language links for every language the page is published in.
export async function renderGuide({
  ctx,
  meta,
  route,
  assets,
  jsonLd = [],
  scripts = [],
  main,
}: {
  ctx: GuideContext;
  meta: Omit<PageMetadataOptions, "locale" | "locales">;
  route: string;
  assets: LeanAssets;
  jsonLd?: readonly object[];
  scripts?: readonly string[];
  main: Html;
}): Promise<string> {
  const { locale } = ctx;
  const [locales, words] = await Promise.all([publishedLocales(meta.path), shellWords(locale)]);
  const metadata: Metadata = await withRootMetadata(
    locale,
    pageMetadata({ ...meta, locale, locales }),
  );
  const languages: PageLanguage[] = locales.map((other) => ({
    locale: other,
    href: localizedPath(other, meta.path),
  }));
  return Document({
    locale,
    head: headTags({ meta: metadata, assets, scripts, jsonLd }),
    route: routeIn(locale, route),
    words,
    languages,
    children: main,
  });
}

// Markup that is already HTML (a resume drawn at build time).
