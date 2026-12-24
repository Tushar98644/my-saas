/** @jsxImportSource @/lean */
import { ROUTES } from "@/components/site/routes";
import { BRAND } from "@/config/brand";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { loadMessages, type Messages } from "@/i18n/messages";
import { appUrl } from "@/lib/env";
import {
  COMPETITORS_CHECKED,
  compareSources,
  compareUpdated,
  ottoReasons,
  type CompareCell,
  type Competitor,
} from "@/content/compare";
import { compareJsonLd } from "@/content/json-ld";
import { competitorsIn } from "@/content/locales";
import { calendarDateIn, calendarMonthIn, COMPARE_INDEX_PAGE, RELATED } from "@/content/pages";
import { comparePath, SEO_PATHS } from "@/content/paths";
import { compareIndexMeta, compareMeta, compareTitleIn } from "@/components/marketing/seo-copy";
import english from "@/data/compare/en.json";
import type { LeanAssets } from "../assets";
import { Fragment, type Html } from "../jsx-runtime";
import { LOGO } from "@/lib/assets/logo";
import {
  ART,
  CheckCta,
  Crumbs,
  crumbsJsonLd,
  External,
  guideContext,
  Hero,
  leanFile,
  LinkRows,
  NoteRows,
  Panel,
  NextReads,
  relatedIn,
  renderGuide,
  rich,
  toolDrawing,
  TwoColumns,
} from "./guide-parts";

type CompareWords = Messages["compare"];

const INDEX_ROUTE = COMPARE_INDEX_PAGE.path;
const PAGE_ROUTE = `${COMPARE_INDEX_PAGE.path}/[competitor]`;

const headlineOf = (t: CompareWords, competitor: Competitor) =>
  competitor.worth?.title ?? compareTitleIn(t, competitor);

export function compareIndexFile(locale: Locale): string {
  return leanFile(locale, "compare");
}

export function compareFile(locale: Locale, slug: string): string {
  return leanFile(locale, `compare/${slug}`);
}

const RESUME_TOOLS = [
  "jobscan",
  "rezi",
  "kickresume",
  "resume-io",
  "enhancv",
  "novoresume",
  "zety",
  "canva",
  "flowcv",
  "reactive-resume",
];

const PIPELINE = [
  ["check", "resume-checker"],
  ["jobs", "who-is-hiring"],
  ["extension", "extension"],
] as const;

function PipelineStrip({
  t,
  under = false,
}: {
  t: CompareWords["pipeline"];
  under?: boolean;
}): Html {
  return (
    <Panel id="pipeline-title" title={t.title} paint="blue" under={under}>
      <p class="i">{fmt(t.intro, { brand: BRAND.name })}</p>
      <ol role="list" class="pl">
        {PIPELINE.map(([step, art]) => (
          <li>
            <b>{t.steps[step].title}</b>
            <span>{t.steps[step].text}</span>
            <img {...toolDrawing(art)} alt="" loading="lazy" />
          </li>
        ))}
      </ol>
    </Panel>
  );
}

function Sides({
  competitor,
  caption,
  alternative,
}: {
  competitor: Competitor;
  caption: string;
  alternative: string;
}): Html {
  const products: Record<string, { rows: readonly { otto: string }[] }> = english.products;
  const { rows } = products[competitor.slug]!;
  const shown = ["paid", "free"].map(
    (name) => competitor.rows[rows.findIndex((row) => row.otto === name)]!,
  );
  const answers = (side: "otto" | "them") => (
    <dl>
      {shown.map((row) => (
        <div>
          <dt>{row.label}</dt>
          <dd>{row[side].answer}</dd>
        </div>
      ))}
    </dl>
  );
  return (
    <div class="vs" role="group" aria-label={caption}>
      <div>
        <p>
          <img src={LOGO} alt="" width="40" height="40" />
          <b>{BRAND.name}</b>
          <small>{alternative}</small>
        </p>
        {answers("otto")}
      </div>
      <div>
        <p>
          <i class="lo" aria-hidden="true">
            {competitor.name[0]}
          </i>
          <b>{competitor.name}</b>
        </p>
        {answers("them")}
      </div>
    </div>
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

function CompareTable({ competitor, caption }: { competitor: Competitor; caption: string }): Html {
  return (
    <div class="vt">
      <table>
        <caption class="sr">{caption}</caption>
        <thead>
          <tr>
            <td></td>
            <th scope="col">
              <img src={LOGO} alt="" width="20" height="20" />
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
  const [ctx, t, tools, competitors] = await Promise.all([
    guideContext(locale),
    loadMessages(locale, "compare"),
    loadMessages(locale, "boardTools"),
    competitorsIn(locale),
  ]);
  const { format, href, product, seo } = ctx;
  const crumbs = [
    { name: product.common.home, path: href(ROUTES.home) },
    { name: t.crumb, path: href(COMPARE_INDEX_PAGE.path) },
  ];
  const month = (chunk: string) => <time datetime={COMPETITORS_CHECKED.slice(0, 7)}>{chunk}</time>;
  const group = (id: "resume" | "apply", paint: "blue" | "iris", list: readonly Competitor[]) => ({
    rows: list.length,
    card: (
      <Panel id={`${id}-title`} title={tools.group[id].title} paint={paint} under>
        <LinkRows
          rows={list.map((competitor) => ({
            href: href(comparePath(competitor.slug)),
            title: headlineOf(t, competitor),
            text: ottoReasons(competitor)[0]?.text,
            letter: competitor.name[0],
          }))}
        />
      </Panel>
    ),
  });
  const isResumeTool = ({ slug }: Competitor) => RESUME_TOOLS.includes(slug);
  const main = (
    <div class="gu sj">
      <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />
      <Hero
        title={fmt(t.index.title, { brand: BRAND.name })}
        lead={fmt(t.index.intro, { short: BRAND.shortName })}
        facts={rich(
          t.index.facts,
          { link: month },
          { month: calendarMonthIn(format, COMPETITORS_CHECKED) },
        )}
        art={ART.tools}
      />
      <section aria-labelledby="comparisons-title">
        <h2 id="comparisons-title">{fmt(t.index.listTitle, { brand: BRAND.name })}</h2>
        <TwoColumns
          cards={[
            group("resume", "blue", competitors.filter(isResumeTool)),
            group(
              "apply",
              "iris",
              competitors.filter((competitor) => !isResumeTool(competitor)),
            ),
            { rows: 4, card: <PipelineStrip t={t.pipeline} under /> },
          ]}
        />
      </section>
      <CheckCta
        ctx={ctx}
        title={fmt(t.index.cta, { brand: BRAND.name })}
        text={seo.checkCta.text}
      />
      <NextReads
        title={product.common.keepReading}
        links={await relatedIn(ctx, ["ats", "templates", "pricing"])}
      />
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
  const { worth } = competitor;
  const title = headlineOf(t, competitor);
  const meta = compareMeta(t, competitor);
  const checked = competitor.asListed
    ? fmt(page.asListed, { month: calendarMonthIn(format, competitor.checked) })
    : fmt(page.checkedOn, { date: calendarDateIn(format, competitor.checked) });
  const readOn = (day: string) =>
    day === competitor.checked
      ? checked
      : fmt(page.checkedOn, { date: calendarDateIn(format, day) });
  const others = all.filter((other) => other.slug !== competitor.slug);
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
  const caption = fmt(page.tableCaption, names);
  const reasons = {
    rows: ottoReasons(competitor).length,
    card: (
      <Panel id="reasons-title" title={fmt(page.reasonsTitle, names)} paint="iris">
        <NoteRows notes={ottoReasons(competitor)} mark="yes" />
      </Panel>
    ),
  };
  const pipeline = <PipelineStrip t={t.pipeline} />;
  const against = worth?.notes.at(-1);
  const main = (
    <div class="gu sj">
      <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />
      <Hero
        title={title}
        lead={worth ? worth.lead : fmt(page.intro, names)}
        facts={worth ? worth.rival : priceLine}
        aside={
          <Sides competitor={competitor} caption={caption} alternative={fmt(page.eyebrow, names)} />
        }
      >
        <section aria-labelledby="verdict-title" class="ha">
          <h2 id="verdict-title" class="sr">
            {page.tryTitle}
          </h2>
          <a class="b p l" href={href(SEO_PATHS.jobMatch)}>
            {page.matchCheck}
          </a>
          <p>{page.noSignIn}</p>
        </section>
      </Hero>

      <section aria-labelledby="glance-title">
        <h2 id="glance-title">{fmt(page.sideBySide, names)}</h2>
        <CompareTable competitor={competitor} caption={caption} />
        <p class="nn">
          {rich(page.fromSite, { link: time }, { ...names, checked })}{" "}
          {competitor.pricedByCountry ? `${fmt(page.byCountry, names)} ` : null}
          {rich(page.pricesChange, { link: sourcesLink })}
        </p>
      </section>

      {worth && against ? (
        <Fragment>
          <TwoColumns
            cards={[
              {
                rows: worth.notes.length - 1,
                card: (
                  <Panel id="worth-title" title={worth.heading} paint="blue">
                    <NoteRows notes={worth.notes.slice(0, -1)} />
                  </Panel>
                ),
              },
              reasons,
              {
                rows: 1,
                card: (
                  <Panel id="against-title" title={against.title} paint="coral" under>
                    <p>{against.text}</p>
                  </Panel>
                ),
              },
            ]}
          />
          {pipeline}
        </Fragment>
      ) : (
        <TwoColumns cards={[reasons, { rows: 4, card: pipeline }]} />
      )}

      <CheckCta ctx={ctx} title={fmt(page.pickTitle, names)} text={page.pickText} />

      <section aria-labelledby="sources-title" class="so">
        <h2 id="sources-title">{page.sources}</h2>
        <ul role="list">
          {compareSources(competitor).map((source) => (
            <li>
              <External href={source.url} newTab={seo.newTab}>
                {source.label}
              </External>
              <span>
                {new URL(source.url).hostname} · {readOn(source.checked)}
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

      <Panel id="more-title" title={page.moreTitle} paint="iris">
        <LinkRows
          columns={3}
          rows={[
            ...others.map((other) => ({
              href: href(comparePath(other.slug)),
              title: headlineOf(t, other),
            })),
            { href: href(RELATED.ats.href), title: product.related.ats.title },
          ]}
        />
      </Panel>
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
        { ...meta, headline: title, lastModified: compareUpdated(competitor) },
        appUrl(),
        locale,
      ),
      crumbsJsonLd(crumbs, locale),
    ],
    main,
  });
}
