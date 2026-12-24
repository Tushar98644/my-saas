/** @jsxImportSource @/lean */
import type { Metadata } from "next";
import { pageMetadata, type PageMetadataOptions } from "@/components/site/page-metadata";
import { ART_HEIGHT, ART_WIDTH } from "@/components/site/tool-art";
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
import { keptLinks } from "@/content/kept";
import { picture } from "@/lib/assets/pictures";
import { appUrl } from "@/lib/env";
import { breadcrumbJsonLd, type Crumb } from "@/content/json-ld";
import { RELATED, type RelatedLink } from "@/content/pages";
import { SEO_PATHS } from "@/content/paths";
import { relatedLinks, type ProductMessages } from "@/components/marketing/product-copy";
import type { LeanAssets } from "../assets";
import { headTags, withRootMetadata } from "../head";
import { Fragment, type Child, type Html } from "../jsx-runtime";
import { Document, shellWords, type PageLanguage } from "../shell";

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

function routeIn(locale: Locale, route: string): string {
  return locale === "en" ? route : `/[lang]${route}`;
}

export function leanFile(locale: Locale, name: string): string {
  return `_l/p/${localeSegment(locale)}/${name}.html`;
}

// Tags first, then {values} in each piece, so a value can never add a tag.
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

export function textLink(href: string) {
  return function TextLink(chunk: string) {
    return <a href={href}>{chunk}</a>;
  };
}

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

export function Crumbs({ label, crumbs }: { label: string; crumbs: readonly Crumb[] }): Html {
  return (
    <nav aria-label={label}>
      <ol class="bc">
        {crumbs.map((crumb, index) => (
          <li>
            {index === crumbs.length - 1 ? (
              <span aria-current="page">{crumb.name}</span>
            ) : (
              <a href={crumb.path}>{crumb.name}</a>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export const crumbsJsonLd = (crumbs: readonly Crumb[], locale?: Locale) =>
  breadcrumbJsonLd(crumbs, appUrl(), locale);

export type Art = { src: string; width: number; height: number };

const drawing = (name: string, width: number, height: number): Art => ({
  src: picture(`/board/${name}.avif`),
  width,
  height,
});
export const ART = {
  tools: drawing("tools", 430, 284),
  resumes: drawing("resumes", 430, 327),
  board: drawing("my-jobs", 352, 277),
  door: drawing("front-door", 774, 881),
  startups: drawing("startups", 470, 295),
} as const;
export const toolDrawing = (name: string): Art => drawing(`tools/${name}`, ART_WIDTH, ART_HEIGHT);

export function Hero({
  eyebrow,
  title,
  lead,
  facts,
  art,
  aside,
  children,
}: {
  eyebrow?: string;
  title: Child;
  lead: Child;
  facts?: Child;
  art?: Art;
  aside?: Child;
  children?: Child;
}): Html {
  const narrow = art && art.height > art.width;
  return (
    <header class={aside ? "sh gh v" : "sh gh"}>
      <div>
        <h1>{title}</h1>
        <p>{lead}</p>
        {eyebrow || facts ? (
          <p class="fx">
            {eyebrow ? <b>{eyebrow}</b> : null} {facts}
          </p>
        ) : null}
        {children}
      </div>
      {aside ??
        (art ? <img class={narrow ? "n" : undefined} {...art} alt="" loading="lazy" /> : null)}
    </header>
  );
}

export const Em = ({ children }: { children?: Child }) => <em class="display-em">{children}</em>;

export type Paint = "blue" | "coral" | "iris" | "pink" | "sky";

export function Panel({
  id,
  title,
  paint,
  under = false,
  children,
}: {
  id: string;
  title: Child;
  paint: Paint;
  under?: boolean;
  children?: Child;
}): Html {
  return under ? (
    <div class="pn" data-paint={paint}>
      <h3 id={id}>{title}</h3>
      {children}
    </div>
  ) : (
    <section aria-labelledby={id} class="pn" data-paint={paint}>
      <h2 id={id}>{title}</h2>
      {children}
    </section>
  );
}

export type LinkRow = {
  href: string;
  title: string;
  text?: string;
  meta?: string;
  art?: string;
  letter?: string;
};

export function LinkRows({
  rows,
  columns = 1,
}: {
  rows: readonly LinkRow[];
  columns?: 1 | 2 | 3 | 4;
}): Html {
  return (
    <ul role="list" class="en" data-n={columns}>
      {rows.map(({ href, title, text, meta, art, letter }) => (
        <li>
          <a href={href}>
            <b>{title}</b>
            {text ? <span>{text}</span> : null}
            {meta ? <small>{meta}</small> : null}
            {art ? <img {...toolDrawing(art)} alt="" loading="lazy" /> : null}
            {letter ? (
              <i class="lo" aria-hidden="true">
                {letter}
              </i>
            ) : null}
          </a>
        </li>
      ))}
    </ul>
  );
}

export type LeanNote = { title: string; text: Child };

export function NoteRows({
  notes,
  mark,
  columns = 1,
}: {
  notes: readonly LeanNote[];
  mark?: "yes" | "no";
  columns?: 1 | 2;
}): Html {
  return (
    <ul role="list" class="nr" data-m={mark} data-n={columns}>
      {notes.map((note) => (
        <li>
          <h3>{note.title}</h3>
          <p>{note.text}</p>
        </li>
      ))}
    </ul>
  );
}

export function TwoColumns({ cards }: { cards: readonly { rows: number; card: Html }[] }): Html {
  const total = cards.reduce((sum, { rows }) => sum + rows + 1, 0);
  let right = 0;
  let least = Infinity;
  for (let set = 0; set < 2 ** cards.length; set += 2) {
    const rows = cards.reduce((sum, card, i) => sum + (set & (1 << i) ? card.rows + 1 : 0), 0);
    if (Math.abs(total - 2 * rows) >= least) continue;
    least = Math.abs(total - 2 * rows);
    right = set;
  }
  return (
    <div class="c2">
      {[false, true].map((side) => (
        <div>{cards.filter((_, i) => !!(right & (1 << i)) === side).map(({ card }) => card)}</div>
      ))}
    </div>
  );
}

export function Contents({ entries }: { entries: readonly { id: string; title: string }[] }): Html {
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

export function Closing({
  id,
  title,
  text,
  art,
  children,
}: {
  id: string;
  title: string;
  text: Child;
  art: string;
  children?: Child;
}): Html {
  return (
    <section aria-labelledby={id} class="sc">
      <div>
        <h2 id={id}>{title}</h2>
        <p>{text}</p>
        <div>{children}</div>
      </div>
      <img {...toolDrawing(art)} alt="" loading="lazy" />
    </section>
  );
}

export function CheckCta({
  ctx,
  title,
  text,
}: {
  ctx: GuideContext;
  title: string;
  text: string;
}): Html {
  const labels = ctx.product.common.checkButtons;
  return (
    <Closing id="check-cta-title" title={title} text={text} art="job-match">
      <a class="b p l" href={ctx.href(SEO_PATHS.jobMatch)}>
        {labels.match}
      </a>
      <a class="b g l" href={ctx.href(ROUTES.studio)}>
        {labels.check}
      </a>
    </Closing>
  );
}

export function NextReads({
  title,
  links,
}: {
  title: string;
  links: readonly RelatedLink[];
}): Html {
  return (
    <Panel id="related-title" title={title} paint="iris">
      <LinkRows columns={3} rows={links} />
    </Panel>
  );
}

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

export type LeanFaq = { question: string; answer: Child };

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

export function FaqColumns({ items }: { items: readonly LeanFaq[] }): Html {
  const half = Math.ceil(items.length / 2);
  return (
    <div class="hv">
      <FaqList items={items.slice(0, half)} />
      <FaqList items={items.slice(half)} />
    </div>
  );
}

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
