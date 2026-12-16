/** @jsxImportSource @/lean */
// The ATS guides (/ats and one page per hiring system) as plain HTML, as the App Router pages printed them, written to
// public/_l/p by scripts/lean-build.ts (docs/page-weight/REPORT.md 5, wave 6). A guide's job link check answers as
// a link is typed with src/lean/client/job-link.ts; without it the form still goes to the match check.
import { ROUTES } from "@/components/site/routes";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { loadMessages } from "@/i18n/messages";
import { isPublished } from "@/i18n/publish";
import type { HiringNote } from "@/lib/ats/types";
import { appUrl } from "@/lib/env";
import { isListedSystem } from "@/lib/job-feed/company-directory";
import {
  ATS_GUIDES,
  atsGuide,
  generalAdvice,
  guideHeadline,
  guideSources,
  readsFiles,
  topicList,
  topTip,
  type AtsGuide,
  type GuideWords,
} from "@/lib/seo-pages/ats";
import { jobLinkLine, readJobLink, type SystemNames } from "@/lib/seo-pages/job-link";
import { atsGuideJsonLd } from "@/lib/seo-pages/json-ld";
import { atsTranslation } from "@/lib/seo-pages/locales";
import { ATS_INDEX_PAGE } from "@/lib/seo-pages/pages";
import {
  atsPath,
  JOB_MATCH_PARAM,
  SEO_PAGES_UPDATED,
  SEO_PATHS,
  systemCompaniesPath,
} from "@/lib/seo-pages/paths";
import { atsGuideMeta, atsIndexMeta } from "../../app/[lang]/(marketing)/_components/seo-copy";
import type { LeanAssets } from "../assets";
import { Fragment, type Html } from "../jsx-runtime";
import { LOGO_SRC } from "../shell";
import {
  Band,
  CheckCta,
  Crumbs,
  crumbsJsonLd,
  Em,
  External,
  guideContext,
  guideScripts,
  Intro,
  leanFile,
  LinkCards,
  Related,
  relatedIn,
  renderGuide,
  rich,
} from "./guide-parts";

const INDEX_ROUTE = ATS_INDEX_PAGE.path;
const GUIDE_ROUTE = `${ATS_INDEX_PAGE.path}/[system]`;

// The job link field's hint: an address, the same in every language.
const LINK_HINT = "https://…";

export function atsIndexFile(locale: Locale): string {
  return leanFile(locale, "ats");
}

export function atsGuideFile(locale: Locale, system: string): string {
  return leanFile(locale, `ats/${system}`);
}

const SYSTEM_NAMES = Object.fromEntries(
  ATS_GUIDES.map((guide) => [guide.id, guide.name]),
) as SystemNames;

export async function renderAtsIndex(locale: Locale, assets: LeanAssets): Promise<string> {
  const [ctx, t, translation] = await Promise.all([
    guideContext(locale),
    loadMessages(locale, "ats"),
    atsTranslation(locale),
  ]);
  const { format, href, product, seo } = ctx;
  const cards = ATS_GUIDES.map((english) => {
    const guide = translation ? atsGuide(english.id, translation, t.topics.titles) : english;
    const tip = translation
      ? topTip(english, { notes: guide.notes, screeningTip: translation.screeningTip })
      : topTip(english);
    return {
      href: href(atsPath(guide.id)),
      title: guide.name,
      text: tip,
      meta:
        guide.notes.length > 1
          ? fmt(t.index.notes, { count: format.number(guide.notes.length) })
          : undefined,
    };
  });
  const crumbs = [
    { name: product.common.home, path: href(ROUTES.home) },
    { name: t.crumb, path: href(ATS_INDEX_PAGE.path) },
  ];
  const main = (
    <div class="gu">
      <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />
      <Intro
        eyebrow={t.index.eyebrow}
        title={
          <Fragment>
            {t.index.title} <Em>{t.index.titleEm}</Em>
          </Fragment>
        }
        lead={[fmt(t.index.intro, { count: format.number(ATS_GUIDES.length) })]}
      />
      <section aria-labelledby="systems-title" class="hl">
        <h2 id="systems-title" class="sr">
          {t.index.systems}
        </h2>
        <LinkCards cards={cards} />
      </section>
      <Band />
      <section aria-labelledby="general-title" class="ga">
        <h2 id="general-title">{t.index.generalTitle}</h2>
        <p class="i">{t.index.generalIntro}</p>
        <ul role="list" class="tr">
          {generalAdvice(translation).map((tip) => (
            <li>
              <h3>{tip.title}</h3>
              <p class="t">{tip.text}</p>
            </li>
          ))}
        </ul>
      </section>
      <div class="s">
        <CheckCta ctx={ctx} title={seo.checkCta.title} text={seo.checkCta.text} />
      </div>
      <div class="s">
        <Related
          title={product.common.keepReading}
          links={await relatedIn(ctx, ["templates", "compare", "pricing"])}
        />
      </div>
    </div>
  );
  return renderGuide({
    ctx,
    meta: atsIndexMeta(t, format),
    route: INDEX_ROUTE,
    assets,
    jsonLd: [crumbsJsonLd(crumbs, locale)],
    main,
  });
}

function NoteRow({
  note,
  sourceLabel,
  t,
  newTab,
}: {
  note: HiringNote;
  sourceLabel: string;
  t: GuideWords["t"]["guide"];
  newTab: string;
}): Html {
  return (
    <li>
      <p class="fa">{note.fact}</p>
      <p class="t">
        <b>{`${t.whatToDo} `}</b>
        {note.todo}
      </p>
      <p class="su">
        {note.optIn ? <span>{t.optIn}</span> : null}
        <span>
          {`${t.source} `}
          <External href={note.source.url} newTab={newTab}>
            {sourceLabel}
          </External>
        </span>
      </p>
    </li>
  );
}

export async function renderAtsGuide(
  locale: Locale,
  guide: AtsGuide,
  assets: LeanAssets,
): Promise<string> {
  const [ctx, t, translation] = await Promise.all([
    guideContext(locale),
    loadMessages(locale, "ats"),
    atsTranslation(locale),
  ]);
  const { format, href, product, seo } = ctx;
  const words: GuideWords = { locale, t };
  const page = t.guide;
  const sources = guideSources(guide, words);
  const labels = new Map(sources.map((source) => [source.url, source.label]));
  const others = ATS_GUIDES.filter((other) => other.id !== guide.id);
  // The companies that hire through it (/companies/ats/<id>, a page rendered on request from the day's rows),
  // for a system the job read knows companies by, in a language that publishes the company pages.
  const companies =
    isListedSystem(guide.id) && (await isPublished(locale, systemCompaniesPath(guide.id)))
      ? systemCompaniesPath(guide.id)
      : null;
  const count = guide.notes.length;
  const meta = atsGuideMeta(guide, words);
  const headline = guideHeadline(guide, words);
  const buttons = product.common.checkButtons;
  const crumbs = [
    { name: product.common.home, path: href(ROUTES.home) },
    { name: t.crumb, path: href(ATS_INDEX_PAGE.path) },
    { name: guide.name, path: href(atsPath(guide.id)) },
  ];
  const { empty, unknown, same, other, readGuide } = t.jobLink;
  const main = (
    <div class="gu">
      <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />
      <Intro
        eyebrow={page.eyebrow}
        title={headline}
        lead={[
          guide.what,
          `${format.plural(page.count, count)} ${fmt(page.setUp, { name: guide.name })}`,
        ]}
      />
      <Band near />
      <div class="ag">
        <div>
          <section aria-labelledby="spot-title" class="sp">
            <h2 id="spot-title">{fmt(page.spotTitle, { name: guide.name })}</h2>
            <p class="t">{guide.spot}</p>
            <form
              action={href(SEO_PATHS.jobMatch)}
              class="jl"
              data-s={guide.id}
              data-w={JSON.stringify({ empty, unknown, same, other, readGuide })}
              data-n={JSON.stringify(SYSTEM_NAMES)}
              data-g={`${href(ATS_INDEX_PAGE.path)}/`}
            >
              <label for="jl">{t.jobLink.label}</label>
              <div>
                <input
                  id="jl"
                  type="text"
                  name={JOB_MATCH_PARAM}
                  required
                  inputmode="url"
                  enterkeyhint="go"
                  autocomplete="off"
                  autocapitalize="off"
                  spellcheck="false"
                  maxlength="2048"
                  placeholder={LINK_HINT}
                />
                <button type="submit" class="b p">
                  {t.jobLink.submit}
                </button>
              </div>
            </form>
            <div class="on">
              <img src={LOGO_SRC} alt="" width="20" height="20" loading="lazy" />
              <p>
                <b>Otto</b>
              </p>
              <p aria-live="polite" aria-atomic="true">
                {jobLinkLine(readJobLink(""), guide.id, SYSTEM_NAMES, t.jobLink)}
              </p>
            </div>
          </section>

          {readsFiles(guide) ? null : (
            <section aria-labelledby="file-title">
              <h2 id="file-title">{t.topics.titles.file}</h2>
              <p class="i">
                {rich(
                  page.noFileNotes,
                  { link: (chunk) => <a href="#general-title">{chunk}</a> },
                  { name: guide.name },
                )}
              </p>
            </section>
          )}

          {guide.sections.map((section) => (
            <section aria-labelledby={`${section.topic}-title`}>
              <h2 id={`${section.topic}-title`}>{section.title}</h2>
              <ul role="list" class="tr">
                {section.notes.map((note) => (
                  <NoteRow
                    note={note}
                    sourceLabel={labels.get(note.source.url) ?? note.source.label}
                    t={page}
                    newTab={seo.newTab}
                  />
                ))}
              </ul>
            </section>
          ))}

          <section aria-labelledby="general-title">
            <h2 id="general-title">{page.generalTitle}</h2>
            <p class="i">
              {fmt(page.generalIntro, {
                name: guide.name,
                count: format.number(ATS_GUIDES.length),
              })}
            </p>
            <ul role="list" class="tr t1">
              {generalAdvice(translation).map((tip) => (
                <li>
                  <h3>{tip.title}</h3>
                  <p class="t">{tip.text}</p>
                </li>
              ))}
            </ul>
          </section>

          <CheckCta ctx={ctx} title={seo.checkCta.title} text={seo.checkCta.text} />

          <section aria-labelledby="sources-title">
            <h2 id="sources-title">{page.sourcesTitle}</h2>
            <ul role="list" class="tr ss">
              {sources.map((source) => (
                <li>
                  <External href={source.url} newTab={seo.newTab}>
                    {source.label}
                  </External>
                  <span>
                    {new URL(source.url).hostname}
                    {source.byTopic
                      ? null
                      : ` · ${fmt(t.sources.covers, { topics: topicList(source.topics, words) })}`}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside aria-label={page.aside}>
          <section aria-labelledby="side-cta-title">
            <h2 id="side-cta-title">{fmt(page.sideTitle, { name: guide.name })}</h2>
            <p>{page.sideText}</p>
            <a class="b p" href={href(SEO_PATHS.jobMatch)}>
              {buttons.match}
            </a>
            <a class="lk" href={href(ROUTES.studio)}>
              {buttons.check}
            </a>
          </section>
          <h2 id="more-title" class="km">
            {page.moreTitle}
          </h2>
          <ul role="list" aria-labelledby="more-title">
            {others.map((other) => (
              <li>
                <a href={href(atsPath(other.id))}>{other.name}</a>
              </li>
            ))}
          </ul>
          <ul role="list">
            {companies ? (
              <li>
                <a class="lk" href={href(companies)}>
                  {fmt(page.companiesLink, { name: guide.name })}
                </a>
              </li>
            ) : null}
            <li>
              <a class="lk" href={href(SEO_PATHS.resumeTemplates)}>
                {page.templatesLink}
              </a>
            </li>
            <li>
              <a class="lk" href={href(SEO_PATHS.compare)}>
                {page.compareLink}
              </a>
            </li>
          </ul>
        </aside>
      </div>
    </div>
  );
  return renderGuide({
    ctx,
    meta,
    route: GUIDE_ROUTE,
    assets,
    jsonLd: [
      atsGuideJsonLd(
        guide,
        {
          path: meta.path,
          description: meta.description,
          lastModified: SEO_PAGES_UPDATED,
          headline,
        },
        appUrl(),
        locale,
        sources,
      ),
      crumbsJsonLd(crumbs, locale),
    ],
    scripts: [guideScripts(assets).jobLink],
    main,
  });
}

// The guide in a language, with its notes in that language where they are translated.
export async function atsGuideIn(locale: Locale, system: AtsGuide["id"]): Promise<AtsGuide> {
  const [t, translation] = await Promise.all([loadMessages(locale, "ats"), atsTranslation(locale)]);
  return atsGuide(system, translation, t.topics.titles);
}
