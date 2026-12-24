/** @jsxImportSource @/lean */
import { createElement } from "react";
import { ResumeWeb } from "@/features/resume/components/web/resume-web";
import { toolFrame } from "@/components/site/tool-frame";
import { ROUTES } from "@/components/site/routes";
import { TOOL_ART } from "@/components/site/tool-art";
import { kindOf } from "@/features/board/lib/kind-of";
import { GROUP_NAMES, kindsIn, WORK_KINDS, type KindGroup } from "@/features/board/lib/kinds";
import { packOccupation } from "@/features/jobs/lib/store/codes";
import { PLANS, resumeLimit } from "@/config/plans";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { loadMessages, type Messages } from "@/i18n/messages";
import en from "@/data/texts/en/resume-examples.json";
import { isProTemplate, TEMPLATE_INFO } from "@/features/resume/lib/pdf/templates";
import { DEFAULT_TEMPLATE, TEMPLATE_IDS } from "@/features/resume/lib/schema";
import { exampleResume, relatedExamples, type RoleExample } from "@/content/examples";
import { examplesIn } from "@/content/locales/examples";
import {
  JOB_LISTS_PATH,
  jobListPath,
  listOf,
  listTitle,
  roleIn,
} from "@/features/jobs/lib/lists/lists";
import { RELATED, RESUME_EXAMPLES_PAGE } from "@/content/pages";
import { examplePath, SEO_PATHS } from "@/content/paths";
import { exampleHeadlineIn, exampleMeta, examplesIndexMeta } from "@/components/marketing/seo-copy";
import { lineCheckNote } from "@/components/marketing/line-check";
import type { LeanAssets } from "../assets";
import { Fragment, raw, type Html } from "../jsx-runtime";
import { LOGO } from "@/lib/assets/logo";
import { MoreTools } from "../tool-parts";
import {
  ART,
  Closing,
  Crumbs,
  crumbsJsonLd,
  Em,
  FaqColumns,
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
  TwoColumns,
  type Paint,
} from "./guide-parts";
import { Pills } from "./startup-parts";

const EXAMPLES_PATH = SEO_PATHS.resumeExamples;
const INDEX_ROUTE = EXAMPLES_PATH;
const EXAMPLE_ROUTE = `${EXAMPLES_PATH}/[role]`;

type ExamplesWords = Messages["resumeExamples"];
type ExampleWords = ExamplesWords["example"];

export function examplesIndexFile(locale: Locale): string {
  return leanFile(locale, "resume-examples");
}

export function exampleFile(locale: Locale, slug: string): string {
  return leanFile(locale, `resume-examples/${slug}`);
}

function studioExampleHref(locale: Locale, slug: string): string {
  const query = new URLSearchParams({
    example: slug,
    ...(locale === "en" ? {} : { lang: locale }),
  });
  return `${ROUTES.studio}?${query}`;
}

function StartButton({
  locale,
  example,
  label,
}: {
  locale: Locale;
  example: RoleExample;
  label: string;
}): Html {
  return (
    <button type="button" class="b p l" data-h={studioExampleHref(locale, example.slug)}>
      {label}
      <span class="sr">: {example.role}</span>
    </button>
  );
}

const PAINTS: Partial<Record<KindGroup, Paint>> = {
  tech: "blue",
  corporate: "sky",
  commercial: "iris",
  health: "pink",
};
function groupOf({ occupation }: RoleExample): KindGroup {
  // IT support: the board files it with customer support.
  if (occupation.startsWith("15-123")) return "tech";
  const kind = WORK_KINDS[kindOf(packOccupation(occupation), 0) - 1] ?? "other";
  return GROUP_NAMES.find((group) => kindsIn(group).includes(kind)) ?? "other";
}

const SHOWN = ["software-engineer", "registered-nurse", "account-executive"];

export async function renderExamplesIndex(locale: Locale, assets: LeanAssets): Promise<string> {
  const [ctx, all, board, examples, frame] = await Promise.all([
    guideContext(locale),
    loadMessages(locale, "resumeExamples"),
    loadMessages(locale, "board"),
    examplesIn(locale),
    toolFrame(locale, "resumeExamples"),
  ]);
  const { format, href, product } = ctx;
  const t = all.index;
  const crumbs = [
    { name: product.common.home, path: href(ROUTES.home) },
    { name: all.crumb, path: href(RESUME_EXAMPLES_PAGE.path) },
  ];
  const values = {
    count: format.number(TEMPLATE_IDS.length),
    free: PLANS.free.name,
    pro: PLANS.pro.name,
    proResumes: format.number(resumeLimit("pro")),
  };
  // In the English file's order, so a translation can't reorder the notes.
  const how = (Object.keys(en.index.how) as (keyof typeof en.index.how)[]).map((key) => ({
    title: fmt(t.how[key].title, values),
    text: rich(
      t.how[key].text,
      key === "skills" ? { link: textLink(href(SEO_PATHS.jobMatch)) } : {},
      values,
    ),
  }));
  const groups = GROUP_NAMES.map((group) => ({
    id: `kind-${group}`,
    name: board.kindGroup[group],
    paint: PAINTS[group] ?? "coral",
    examples: examples.filter((example) => groupOf(example) === group),
  })).filter((group) => group.examples.length > 0);
  const shown = await Promise.all(
    examples
      .filter(({ slug }) => SHOWN.includes(slug))
      .map(async (example) => ({ example, sheet: await resumePicture(example) })),
  );
  const main = (
    <div class="gu sj" data-tool-back>
      <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />
      <Hero
        eyebrow={t.eyebrow}
        title={
          <Fragment>
            {t.title} <Em>{fmt(t.titleEm, { count: format.number(examples.length) })}</Em>
          </Fragment>
        }
        lead={t.intro}
        facts={t.facts}
        art={ART.resumes}
      >
        <Pills
          label={t.listTitle}
          pills={groups.map((group) => ({
            label: group.name,
            count: format.number(group.examples.length),
            href: `#${group.id}`,
            on: false,
          }))}
        />
      </Hero>
      <section aria-labelledby="examples-title">
        <h2 id="examples-title" class="sr">
          {t.listTitle}
        </h2>
        <ul role="list" class="rs">
          {shown.map(({ example, sheet }) => (
            <li>
              <a href={href(examplePath(example.slug))}>
                <div aria-hidden="true" inert>
                  {sheet}
                </div>
                <b>{example.role}</b>
                <span>{example.card}</span>
              </a>
            </li>
          ))}
        </ul>
        <TwoColumns
          cards={groups.map((group) => ({
            rows: group.examples.length,
            card: (
              <Panel id={group.id} title={group.name} paint={group.paint} under>
                <LinkRows
                  rows={group.examples.map((example) => ({
                    href: href(examplePath(example.slug)),
                    title: example.role,
                    text: example.card,
                  }))}
                />
              </Panel>
            ),
          }))}
        />
      </section>
      <Panel id="how-made-title" title={t.howTitle} paint="blue">
        <NoteRows notes={how} mark="yes" columns={2} />
      </Panel>
      <Closing
        id="closing-title"
        title={t.ctaTitle}
        text={rich(t.ctaText, { link: textLink(href(ROUTES.studio)) })}
        art="job-match"
      >
        <a class="b p l" href={href(SEO_PATHS.jobMatch)}>
          {product.common.checkButtons.match}
        </a>
      </Closing>
      <MoreTools frame={frame} />
      <NextReads
        title={product.common.keepReading}
        links={await relatedIn(ctx, ["builder", "templates", "ats"])}
      />
    </div>
  );
  return renderGuide({
    ctx,
    meta: examplesIndexMeta(all, format),
    route: INDEX_ROUTE,
    assets,
    jsonLd: [crumbsJsonLd(crumbs, locale)],
    main,
  });
}

function formatNote(example: RoleExample, t: ExampleWords): string {
  const { name } = TEMPLATE_INFO[example.resume.template];
  if (!isProTemplate(example.resume.template)) return fmt(t.formatFree, { name });
  return fmt(t.formatPro, {
    name,
    pro: PLANS.pro.name,
    free: PLANS.free.name,
    fallback: TEMPLATE_INFO[DEFAULT_TEMPLATE].name,
  });
}

async function resumeMarkup(example: RoleExample): Promise<string> {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const markup = renderToStaticMarkup(
    createElement(ResumeWeb, { resume: exampleResume(example, 0) }),
  );
  return markup
    .replace(/^<article([^>]*) class="[^"]*"/, "<article$1 class=rv")
    .replaceAll(' class="sr-only"', " class=sr")
    .replaceAll(' class="sm:text-right"', " class=r");
}

const resumePicture = async (example: RoleExample): Promise<Html> =>
  raw(
    (await resumeMarkup(example))
      .replace(/<(\/?)(?:h[1-6]|a|section|article)\b/g, "<$1div")
      .replace(/ (?:id|href|target|rel|aria-labelledby)="[^"]*"/g, ""),
  );

function Lines({
  example,
  t,
  locale,
  lint,
}: {
  example: RoleExample;
  t: ExampleWords;
  locale: Locale;
  lint: Messages["lint"];
}): Html {
  return (
    <Panel id="lines-title" title={t.linesTitle} paint="iris">
      <p class="i">{t.linesIntro}</p>
      <ul role="list" class="ln">
        {example.lines.map((line) => (
          <li>
            <div>
              <p>
                <span class="km">{t.before}</span>
                {line.weak}
              </p>
              <div class="on">
                <img src={LOGO} alt="" width="20" height="20" loading="lazy" />
                <p>
                  <b>Otto</b> · {t.lineCheck}
                </p>
                <p>{lineCheckNote(line.weak, locale, lint)}</p>
              </div>
            </div>
            <p>
              <span class="km">{t.after}</span>
              {line.strong}
            </p>
          </li>
        ))}
      </ul>
    </Panel>
  );
}

async function jobsFor(example: RoleExample) {
  const words = await loadMessages("en", "jobLists");
  const role = [example.role, ...example.titles].map(roleIn).find((found) => found !== null);
  const list = role && listOf(role, false, null, 0);
  return {
    href: list ? jobListPath(list) : JOB_LISTS_PATH,
    title: list ? listTitle(list) : words.hubMeta.title,
    text: words.forRole,
  };
}

export async function renderExample(
  locale: Locale,
  example: RoleExample,
  assets: LeanAssets,
): Promise<string> {
  const [ctx, all, lint, examples, resume] = await Promise.all([
    guideContext(locale),
    loadMessages(locale, "resumeExamples"),
    loadMessages(locale, "lint"),
    examplesIn(locale),
    resumeMarkup(example),
  ]);
  const { href, product } = ctx;
  const t = all.example;
  const path = examplePath(example.slug);
  const crumbs = [
    { name: product.common.home, path: href(ROUTES.home) },
    { name: all.crumb, path: href(RESUME_EXAMPLES_PAGE.path) },
    { name: example.role, path: href(path) },
  ];
  const related = relatedExamples(example).flatMap(
    (english) => examples.find((other) => other.slug === english.slug) ?? [],
  );
  const start = <StartButton locale={locale} example={example} label={t.start} />;
  const main = (
    <div class="gu sj" data-tool-back>
      <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />
      <Hero
        eyebrow={t.eyebrow}
        title={exampleHeadlineIn(all, example)}
        lead={example.intro}
        facts={t.startNote}
        art={toolDrawing(TOOL_ART.resumeExamples)}
      >
        <div class="ha">{start}</div>
      </Hero>
      <div class="ag">
        <section aria-labelledby="example-title" class="ry">
          <h2 id="example-title" class="sr">
            {t.resumeTitle}
          </h2>
          {raw(resume)}
          <p class="nn">
            {example.person} {formatNote(example, t)}
          </p>
        </section>
        <aside>
          <Panel id="skills-title" title={t.skillsTitle} paint="blue">
            <dl class="dr">
              {example.skills.map((group) => (
                <div>
                  <dt>{group.label}</dt>
                  <dd>
                    <ul role="list">
                      {group.items.map((item) => (
                        <li>{item}</li>
                      ))}
                    </ul>
                  </dd>
                </div>
              ))}
              <div>
                <dt>{t.titlesLabel}</dt>
                <dd>{fmt(t.titles, { titles: example.titles.join(", ") })}</dd>
              </div>
            </dl>
            <p class="nn">{rich(t.skillsIntro, { link: textLink(href(RELATED.jobMatch.href)) })}</p>
          </Panel>
        </aside>
      </div>

      <Lines example={example} t={t} locale={locale} lint={lint} />

      <TwoColumns
        cards={[
          {
            rows: example.tips.length,
            card: (
              <Panel id="tips-title" title={t.tipsTitle} paint="blue">
                <NoteRows notes={example.tips} mark="yes" />
              </Panel>
            ),
          },
          {
            rows: example.mistakes.length,
            card: (
              <Panel id="mistakes-title" title={t.mistakesTitle} paint="coral">
                <NoteRows notes={example.mistakes} mark="no" />
              </Panel>
            ),
          },
        ]}
      />

      <section aria-labelledby="example-faq-title" class="qs">
        <h2 id="example-faq-title">{product.common.questions}</h2>
        <FaqColumns items={example.faq} />
      </section>

      <Closing
        id="closing-title"
        title={t.closingTitle}
        text={
          <Fragment>
            {t.closingText} {rich(t.blank, { link: textLink(href(ROUTES.studio)) })}
          </Fragment>
        }
        art={TOOL_ART.resumeBuilder}
      >
        {start}
      </Closing>

      <NextReads
        title={t.moreTitle}
        links={[
          ...(locale === "en" ? [await jobsFor(example)] : []),
          ...related.map((other) => ({
            href: href(examplePath(other.slug)),
            title: exampleHeadlineIn(all, other),
            text: other.card,
          })),
          ...(await relatedIn(ctx, ["builder", "templates"])),
        ]}
      />
    </div>
  );
  return renderGuide({
    ctx,
    meta: exampleMeta(all, example),
    route: EXAMPLE_ROUTE,
    assets,
    jsonLd: [crumbsJsonLd(crumbs, locale)],
    scripts: [assets.scripts.example],
    main,
  });
}
