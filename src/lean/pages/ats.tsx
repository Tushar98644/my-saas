/** @jsxImportSource @/lean */
import { ROUTES } from "@/components/site/routes";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { loadMessages } from "@/i18n/messages";
import { isPublished } from "@/i18n/publish";
import type { HiringNote } from "@/features/jobs/lib/ats/types";
import { appUrl } from "@/lib/env";
import { isListedSystem } from "@/features/jobs/lib/companies/company-directory";
import {
  ATS_GUIDES,
  atsGuide,
  extensionFills,
  generalAdvice,
  GUIDE_ARTICLES,
  guideHeadline,
  guideSources,
  readsFiles,
  topicList,
  topTip,
  type AtsGuide,
  type GuideWords,
} from "@/content/ats";
import { blogArticlesIn } from "@/content/blog";
import { jobLinkLine, readJobLink, type SystemNames } from "@/content/job-link";
import { atsGuideJsonLd } from "@/content/json-ld";
import { atsTranslation } from "@/content/locales";
import { ATS_INDEX_PAGE } from "@/content/pages";
import {
  atsPath,
  blogPath,
  BOARD_PATHS,
  JOB_MATCH_PARAM,
  SEO_PAGES_UPDATED,
  SEO_PATHS,
  systemCompaniesPath,
} from "@/content/paths";
import { atsGuideMeta, atsIndexMeta } from "@/components/marketing/seo-copy";
import type { LeanAssets } from "../assets";
import { Fragment, type Html } from "../jsx-runtime";
import { LOGO } from "@/lib/assets/logo";
import {
  ART,
  CheckCta,
  Contents,
  Crumbs,
  crumbsJsonLd,
  Em,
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
  textLink,
  toolDrawing,
  type Paint,
} from "./guide-parts";

const INDEX_ROUTE = ATS_INDEX_PAGE.path;
const TOPIC_PAINT: Partial<Record<string, Paint>> = { file: "blue", screening: "coral" };
const GUIDE_ROUTE = `${ATS_INDEX_PAGE.path}/[system]`;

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
  const rows = ATS_GUIDES.map((english) => {
    const guide = translation ? atsGuide(english.id, translation, t.topics.titles) : english;
    const tip = translation
      ? topTip(english, { notes: guide.notes, screeningTip: translation.screeningTip })
      : topTip(english);
    return {
      href: href(atsPath(guide.id)),
      title: guide.name,
      letter: guide.name[0],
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
    <div class="gu sj">
      <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />
      <Hero
        title={
          <Fragment>
            {t.index.title} <Em>{t.index.titleEm}</Em>
          </Fragment>
        }
        lead={fmt(t.index.intro, { count: format.number(ATS_GUIDES.length) })}
        art={ART.door}
      />
      <Panel id="systems-title" title={t.index.systems} paint="iris">
        <LinkRows rows={rows} columns={2} />
      </Panel>
      <Panel id="general-title" title={t.index.generalTitle} paint="blue">
        <p class="i">{t.index.generalIntro}</p>
        <NoteRows notes={generalAdvice(translation)} mark="yes" columns={2} />
      </Panel>
      <CheckCta ctx={ctx} title={seo.checkCta.title} text={seo.checkCta.text} />
      <NextReads
        title={product.common.keepReading}
        links={await relatedIn(ctx, ["templates", "compare", "pricing"])}
      />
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
      <div>
        <p class="fa">{note.fact}</p>
        <p class="su">
          {note.optIn ? <span>{t.optIn}</span> : null}
          <span>
            {`${t.source} `}
            <External href={note.source.url} newTab={newTab}>
              {sourceLabel}
            </External>
          </span>
        </p>
      </div>
      <p>
        <b>{`${t.whatToDo} `}</b>
        {note.todo}
      </p>
    </li>
  );
}

export async function renderAtsGuide(
  locale: Locale,
  guide: AtsGuide,
  assets: LeanAssets,
): Promise<string> {
  const [ctx, t, blog, translation, articles] = await Promise.all([
    guideContext(locale),
    loadMessages(locale, "ats"),
    loadMessages(locale, "blog"),
    atsTranslation(locale),
    blogArticlesIn(locale),
  ]);
  const { format, href, product, seo } = ctx;
  const next = GUIDE_ARTICLES[guide.id].flatMap(
    (slug) => articles.find((article) => article.slug === slug) ?? [],
  );
  const words: GuideWords = { locale, t };
  const page = t.guide;
  const sources = guideSources(guide, words);
  const labels = new Map(sources.map((source) => [source.url, source.label]));
  const others = ATS_GUIDES.filter((other) => other.id !== guide.id);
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
  const contents = [
    ...(readsFiles(guide) ? [] : [{ id: "file-title", title: t.topics.titles.file }]),
    ...guide.sections.map(({ topic, title }) => ({ id: `${topic}-title`, title })),
    { id: "general-title", title: page.generalTitle },
    { id: "sources-title", title: page.sourcesTitle },
  ];
  const main = (
    <div class="gu sj">
      <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />
      <Hero
        eyebrow={page.eyebrow}
        title={headline}
        lead={guide.what}
        facts={`${format.plural(page.count, count)} ${fmt(page.setUp, { name: guide.name })}`}
        art={toolDrawing("resume-checker")}
      />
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
              <img src={LOGO} alt="" width="20" height="20" loading="lazy" />
              <p>
                <b>Otto</b>
              </p>
              <p aria-live="polite" aria-atomic="true">
                {jobLinkLine(readJobLink(""), guide.id, SYSTEM_NAMES, t.jobLink)}
              </p>
            </div>
          </section>

          {readsFiles(guide) ? null : (
            <Panel id="file-title" title={t.topics.titles.file} paint="blue">
              <p>
                {rich(
                  page.noFileNotes,
                  { link: (chunk) => <a href="#general-title">{chunk}</a> },
                  { name: guide.name },
                )}
              </p>
            </Panel>
          )}

          {guide.sections.map((section) => (
            <Panel
              id={`${section.topic}-title`}
              title={section.title}
              paint={TOPIC_PAINT[section.topic] ?? "iris"}
            >
              <ul role="list" class="fn">
                {section.notes.map((note) => (
                  <NoteRow
                    note={note}
                    sourceLabel={labels.get(note.source.url) ?? note.source.label}
                    t={page}
                    newTab={seo.newTab}
                  />
                ))}
              </ul>
            </Panel>
          ))}

          <Panel id="general-title" title={page.generalTitle} paint="blue">
            <p class="i">
              {fmt(page.generalIntro, {
                name: guide.name,
                count: format.number(ATS_GUIDES.length),
              })}
            </p>
            <NoteRows notes={generalAdvice(translation)} mark="yes" columns={2} />
          </Panel>

          <CheckCta ctx={ctx} title={seo.checkCta.title} text={seo.checkCta.text} />

          {next.length ? (
            <NextReads
              title={product.common.keepReading}
              links={next.map((article) => ({
                href: href(blogPath(article.slug)),
                title: article.title,
                text: article.description,
              }))}
            />
          ) : null}

          <section aria-labelledby="sources-title" class="so">
            <h2 id="sources-title">{page.sourcesTitle}</h2>
            <ul role="list">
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
          <section aria-labelledby="side-cta-title" class="pn" data-paint="iris">
            <h2 id="side-cta-title">{fmt(page.sideTitle, { name: guide.name })}</h2>
            <p>
              {page.sideText}
              {extensionFills(guide.id) ? (
                <Fragment>
                  {" "}
                  {rich(
                    page.sideExtension,
                    { link: textLink(href(BOARD_PATHS.extension)) },
                    { name: guide.name },
                  )}
                </Fragment>
              ) : null}
            </p>
            <a class="b p" href={href(SEO_PATHS.jobMatch)}>
              {buttons.match}
            </a>
            <a class="b g" href={href(ROUTES.studio)}>
              {buttons.check}
            </a>
          </section>
          <nav aria-label={blog.article.contents} class="pn">
            <p class="km">{blog.article.contents}</p>
            <Contents entries={contents} />
          </nav>
        </aside>
      </div>

      <Panel id="more-title" title={page.moreTitle} paint="iris">
        <LinkRows
          columns={3}
          rows={others.map((other) => ({
            href: href(atsPath(other.id)),
            title: other.name,
            letter: other.name[0],
          }))}
        />
        <ul role="list" class="ml">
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
      </Panel>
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
    scripts: [assets.scripts.jobLink],
    main,
  });
}

export async function atsGuideIn(locale: Locale, system: AtsGuide["id"]): Promise<AtsGuide> {
  const [t, translation] = await Promise.all([loadMessages(locale, "ats"), atsTranslation(locale)]);
  return atsGuide(system, translation, t.topics.titles);
}
