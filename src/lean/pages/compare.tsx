/** @jsxImportSource @/lean */
// The comparisons (/compare and one page per product) as plain HTML, as the App Router pages printed them, written to
// public/_l/p by scripts/lean-build.ts (docs/page-weight/REPORT.md 5, wave 6).
import { ROUTES } from "@/components/site/routes";
import { BRAND } from "@/config/brand";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { loadMessages, type Messages } from "@/i18n/messages";
import { appUrl } from "@/lib/env";
import {
  COMPETITORS_CHECKED,
  ottoReasons,
  type CompareCell,
  type Competitor,
} from "@/lib/seo-pages/compare";
import { compareJsonLd } from "@/lib/seo-pages/json-ld";
import { competitorsIn } from "@/lib/seo-pages/locales";
import {
  calendarDateIn,
  calendarMonthIn,
  COMPARE_INDEX_PAGE,
  RELATED,
} from "@/lib/seo-pages/pages";
import { comparePath, SEO_PATHS } from "@/lib/seo-pages/paths";
import {
  compareIndexMeta,
  compareMeta,
  compareTitleIn,
} from "../../app/[lang]/(marketing)/_components/seo-copy";
import type { LeanAssets } from "../assets";
import type { Html } from "../jsx-runtime";
import { LOGO_SRC } from "../shell";
import {
  Band,
  CheckCta,
  Crumbs,
  crumbsJsonLd,
  External,
  guideContext,
  Intro,
  leanFile,
  LinkCards,
  Related,
  relatedIn,
  renderGuide,
  rich,
  type GuideContext,
} from "./guide-parts";

type CompareWords = Messages["compare"];

const INDEX_ROUTE = COMPARE_INDEX_PAGE.path;
const PAGE_ROUTE = `${COMPARE_INDEX_PAGE.path}/[competitor]`;

export function compareIndexFile(locale: Locale): string {
  return leanFile(locale, "compare");
}

export function compareFile(locale: Locale, slug: string): string {
  return leanFile(locale, `compare/${slug}`);
}

// The whole hunt in one account; facts about Otto only, so they hold on every comparison (compare-parts.tsx).
const PIPELINE = ["check", "jobs", "extension"] as const;

function PipelineStrip({ t }: { t: CompareWords["pipeline"] }): Html {
  return (
    <section aria-labelledby="pipeline-title">
      <div class="pi">
        <h2 id="pipeline-title">{t.title}</h2>
        <p class="i">{fmt(t.intro, { brand: BRAND.name })}</p>
      </div>
      <ol role="list" class="cn">
        {PIPELINE.map((step) => (
          <li>
            <div>
              <b>{t.steps[step].title}</b>
              <span>{t.steps[step].text}</span>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}

function Cell({ cell, name }: { cell: CompareCell; name: string }): Html {
  return (
    <td data-name={name}>
      <b>{cell.answer}</b>
      {cell.detail ? <span>{cell.detail}</span> : null}
    </td>
  );
}

// Otto and the product side by side, a row per question; on a phone each row stacks, each answer under its name.
function CompareTable({ competitor, caption }: { competitor: Competitor; caption: string }): Html {
  return (
    <div class="vt">
      <table>
        <caption class="sr">{caption}</caption>
        <thead>
          <tr>
            <td></td>
            <th scope="col">
              <img src={LOGO_SRC} alt="" width="20" height="20" />
              {BRAND.name}
            </th>
            <th scope="col">{competitor.name}</th>
          </tr>
        </thead>
        <tbody>
          {competitor.rows.map((row) => (
            <tr>
              <th scope="row">{row.label}</th>
              <Cell cell={row.otto} name={BRAND.name} />
              <Cell cell={row.them} name={competitor.name} />
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export async function renderCompareIndex(locale: Locale, assets: LeanAssets): Promise<string> {
  const [ctx, t, competitors] = await Promise.all([
    guideContext(locale),
    loadMessages(locale, "compare"),
    competitorsIn(locale),
  ]);
  const { format, href, product, seo } = ctx;
  const crumbs = [
    { name: product.common.home, path: href(ROUTES.home) },
    { name: t.crumb, path: href(COMPARE_INDEX_PAGE.path) },
  ];
  const month = (chunk: string) => <time datetime={COMPETITORS_CHECKED.slice(0, 7)}>{chunk}</time>;
  const main = (
    <div class="gu">
      <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />
      <Intro
        eyebrow={t.index.eyebrow}
        title={fmt(t.index.title, { brand: BRAND.name })}
        lead={[
          fmt(t.index.intro, { short: BRAND.shortName }),
          rich(
            t.index.facts,
            { link: month },
            { month: calendarMonthIn(format, COMPETITORS_CHECKED) },
          ),
        ]}
      />
      <Band near />
      <PipelineStrip t={t.pipeline} />
      <section aria-labelledby="comparisons-title" class="s">
        <h2 id="comparisons-title">{fmt(t.index.listTitle, { brand: BRAND.name })}</h2>
        <LinkCards
          cards={competitors.map((competitor) => ({
            href: href(comparePath(competitor.slug)),
            title: compareTitleIn(t, competitor),
            text: ottoReasons(competitor)[0]?.text,
          }))}
        />
      </section>
      <Band />
      <CheckCta
        ctx={ctx}
        title={fmt(t.index.cta, { brand: BRAND.name })}
        text={seo.checkCta.text}
      />
      <div class="s">
        <Related
          title={product.common.keepReading}
          links={await relatedIn(ctx, ["ats", "templates", "pricing"])}
        />
      </div>
    </div>
  );
  return renderGuide({
    ctx,
    meta: compareIndexMeta(t, format),
    route: INDEX_ROUTE,
    assets,
    jsonLd: [crumbsJsonLd(crumbs, locale)],
    main,
  });
}

function Buttons({ ctx }: { ctx: GuideContext }): Html {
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

export async function renderCompare(
  locale: Locale,
  competitor: Competitor,
  assets: LeanAssets,
): Promise<string> {
  const [ctx, t, all] = await Promise.all([
    guideContext(locale),
    loadMessages(locale, "compare"),
    competitorsIn(locale),
  ]);
  const { format, href, product, seo } = ctx;
  const page = t.page;
  const title = compareTitleIn(t, competitor);
  const meta = compareMeta(t, competitor);
  const checked = competitor.asListed
    ? fmt(page.asListed, { month: calendarMonthIn(format, competitor.checked) })
    : fmt(page.checkedOn, { date: calendarDateIn(format, competitor.checked) });
  const others = all.filter((other) => other.slug !== competitor.slug);
  // The price contrast a visitor comes for, on the first screen: Otto's free check beside the plan's monthly price.
  const { monthly } = competitor;
  const priceLine = monthly
    ? fmt(page.priceLine, {
        short: BRAND.shortName,
        plan: monthly.plan,
        price: format.currency(monthly.usd, "USD", { trailingZeroDisplay: "stripIfInteger" }),
        date: calendarDateIn(format, monthly.checked ?? competitor.checked),
      })
    : null;
  const names = { brand: BRAND.name, short: BRAND.shortName, name: competitor.name };
  const time = (chunk: string) => <time datetime={competitor.checked}>{chunk}</time>;
  const sourcesLink = (chunk: string) => <a href="#sources-title">{chunk}</a>;
  const mail = (chunk: string) => <a href={`mailto:${BRAND.supportEmail}`}>{chunk}</a>;
  const crumbs = [
    { name: product.common.home, path: href(ROUTES.home) },
    { name: t.crumb, path: href(COMPARE_INDEX_PAGE.path) },
    { name: competitor.name, path: href(comparePath(competitor.slug)) },
  ];
  const main = (
    <div class="gu">
      <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />
      <Intro
        eyebrow={fmt(page.eyebrow, names)}
        title={title}
        lead={priceLine ? [fmt(page.intro, names), priceLine] : [fmt(page.intro, names)]}
      />

      <section aria-labelledby="verdict-title" class="ha">
        <h2 id="verdict-title" class="sr">
          {page.tryTitle}
        </h2>
        <a class="b p l" href={href(SEO_PATHS.jobMatch)}>
          {page.matchCheck}
        </a>
        <p>{page.noSignIn}</p>
      </section>

      <Band />

      <div class="gp">
        <section aria-labelledby="reasons-title">
          <h2 id="reasons-title">{fmt(page.reasonsTitle, names)}</h2>
          <ul role="list" class="cn c2">
            {ottoReasons(competitor).map((note) => (
              <li>
                <div>
                  <h3>{note.title}</h3>
                  <p>{note.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>

        <PipelineStrip t={t.pipeline} />

        <section aria-labelledby="glance-title">
          <h2 id="glance-title">{fmt(page.sideBySide, names)}</h2>
          <p class="i">
            {rich(page.fromSite, { link: time }, { ...names, checked })}{" "}
            {competitor.pricedByCountry ? `${fmt(page.byCountry, names)} ` : null}
            {rich(page.pricesChange, { link: sourcesLink })}
          </p>
          <CompareTable competitor={competitor} caption={fmt(page.tableCaption, names)} />
        </section>

        <section aria-labelledby="pick-title" class="ck pk">
          <div>
            <h2 id="pick-title">{fmt(page.pickTitle, names)}</h2>
            <p>{page.pickText}</p>
          </div>
          <Buttons ctx={ctx} />
        </section>

        <section aria-labelledby="sources-title" class="so">
          <h2 id="sources-title" class="km">
            {page.sources}
          </h2>
          <ul role="list">
            {competitor.sources.map((source) => (
              <li>
                <External href={source.url} newTab={seo.newTab}>
                  {source.label}
                </External>
                <span>
                  {new URL(source.url).hostname} · {checked}
                </span>
              </li>
            ))}
            <li>
              <a class="lk" href={href(ROUTES.pricing)}>
                {fmt(page.pricing, names)}
              </a>
              <span>{page.pricesNote}</span>
            </li>
          </ul>
          <p>{rich(page.trademark, { link: mail }, { ...names, email: BRAND.supportEmail })}</p>
        </section>

        <nav aria-labelledby="more-title" class="mo">
          <h2 id="more-title">{page.moreTitle}</h2>
          <LinkCards
            cards={[
              ...others.map((other) => ({
                href: href(comparePath(other.slug)),
                title: compareTitleIn(t, other),
              })),
              { href: href(RELATED.ats.href), title: product.related.ats.title },
            ]}
          />
        </nav>
      </div>
    </div>
  );
  return renderGuide({
    ctx,
    meta,
    route: PAGE_ROUTE,
    assets,
    jsonLd: [
      compareJsonLd(
        competitor,
        { ...meta, headline: title, lastModified: competitor.checked },
        appUrl(),
        locale,
      ),
      crumbsJsonLd(crumbs, locale),
    ],
    main,
  });
}
