/** @jsxImportSource @/lean */
// The resume examples (/resume-examples and one page per role) as plain HTML, as the App Router pages printed them,
// written to public/_l/p by scripts/lean-build.ts (docs/page-weight/REPORT.md 5, wave 4). The resume itself is drawn
// at build time by the share page's own component (ResumeWeb), so it reads exactly as the studio's web view.
import { createElement } from "react";
import { ResumeWeb } from "@/components/resume-web/resume-web";
import { toolFrame } from "@/components/site-v2/tool-frame";
import { ROUTES } from "@/components/site/routes";
import { PLANS, resumeLimit } from "@/config/plans";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { loadMessages, type Messages } from "@/i18n/messages";
import en from "@/i18n/messages/en/resume-examples";
import { isProTemplate, TEMPLATE_INFO } from "@/lib/pdf/templates";
import { DEFAULT_TEMPLATE, TEMPLATE_IDS } from "@/lib/resume/schema";
import { exampleResume, relatedExamples, type RoleExample } from "@/lib/seo-pages/examples";
import { examplesIn } from "@/lib/seo-pages/locales/examples";
import { RELATED, RESUME_EXAMPLES_PAGE } from "@/lib/seo-pages/pages";
import { examplePath, SEO_PATHS } from "@/lib/seo-pages/paths";
import {
  exampleHeadlineIn,
  exampleMeta,
  examplesIndexMeta,
} from "../../app/[lang]/(marketing)/_components/seo-copy";
import { lineCheckNote } from "../../app/[lang]/(marketing)/resume-examples/_components/line-check";
import type { LeanAssets } from "../assets";
import { Fragment, raw, type Html } from "../jsx-runtime";
import { LOGO_SRC } from "../shell";
import { MoreTools } from "../tool-parts";
import {
  Band,
  CheckCta,
  Crumbs,
  crumbsJsonLd,
  Em,
  FaqList,
  guideContext,
  guideScripts,
  Intro,
  leanFile,
  LinkCards,
  NoteRows,
  Related,
  relatedIn,
  renderGuide,
  rich,
  textLink,
} from "./guide-parts";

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

// The studio opens a copy of the example on its own: the page's button goes there with the slug and the language
// (src/components/studio/example-param.tsx), and src/lean/client/example.ts follows it.
export function studioExampleHref(locale: Locale, slug: string): string {
  const query = new URLSearchParams({
    example: slug,
    ...(locale === "en" ? {} : { lang: locale }),
  });
  return `${ROUTES.studio}?${query}`;
}

// The live page's button (StartFromExample): its label, the role for screen readers, the arrow.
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

export async function renderExamplesIndex(locale: Locale, assets: LeanAssets): Promise<string> {
  const [ctx, all, examples, frame] = await Promise.all([
    guideContext(locale),
    loadMessages(locale, "resumeExamples"),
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
  // In the English file's order, so a translation can't reorder the notes (product-copy.ts noteList).
  const how = (Object.keys(en.index.how) as (keyof typeof en.index.how)[]).map((key) => ({
    title: fmt<string>(t.how[key].title, values),
    text: rich(
      t.how[key].text,
      key === "skills" ? { link: textLink(href(SEO_PATHS.jobMatch)) } : {},
      values,
    ),
  }));
  const main = (
    <div class="gu">
      <Crumbs label={product.common.breadcrumb} crumbs={crumbs} back={frame.back} />
      <Intro
        art={frame.art}
        eyebrow={t.eyebrow}
        title={
          <Fragment>
            {t.title} <Em>{fmt(t.titleEm, { count: format.number(examples.length) })}</Em>
          </Fragment>
        }
        lead={[t.intro]}
      />
      <section aria-labelledby="examples-title" class="hl">
        <h2 id="examples-title" class="sr">
          {t.listTitle}
        </h2>
        <LinkCards
          cards={examples.map((example) => ({
            href: href(examplePath(example.slug)),
            title: example.role,
            text: example.card,
          }))}
        />
      </section>
      <Band />
      <section aria-labelledby="how-made-title">
        <h2 id="how-made-title">{t.howTitle}</h2>
        <NoteRows notes={how} />
      </section>
      <div class="s">
        <CheckCta ctx={ctx} title={t.ctaTitle} text={t.ctaText} />
      </div>
      <div class="s">
        <Related
          title={product.common.keepReading}
          links={await relatedIn(ctx, ["builder", "templates", "jobMatch", "ats"])}
        />
      </div>
      <MoreTools frame={frame} />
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

// The share page's resume (ResumeWeb) drawn once at build time, its few utility classes swapped for site.css's:
// the page column (.rv), the sr-only name heading and the right-hand dates from sm up.
async function resumeHtml(example: RoleExample): Promise<Html> {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const markup = renderToStaticMarkup(
    createElement(ResumeWeb, {
      resume: exampleResume(example, 0),
      headingLevel: 3,
      linked: false,
    }),
  );
  return raw(
    markup
      .replace(/^<article([^>]*) class="[^"]*"/, "<article$1 class=rv")
      .replaceAll(' class="sr-only"', " class=sr")
      .replaceAll(' class="sm:text-right"', " class=r"),
  );
}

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
    <section aria-labelledby="lines-title">
      <h2 id="lines-title">{t.linesTitle}</h2>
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
                <img src={LOGO_SRC} alt="" width="20" height="20" loading="lazy" />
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
    </section>
  );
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
    resumeHtml(example),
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
  const main = (
    <div class="gu">
      <Crumbs label={product.common.breadcrumb} crumbs={crumbs} />
      <Intro eyebrow={t.eyebrow} title={exampleHeadlineIn(all, example)} lead={[example.intro]} />
      <div class="ha">
        <StartButton locale={locale} example={example} label={t.start} />
        <p>{t.startNote}</p>
      </div>

      <section aria-labelledby="example-title" class="hl">
        <h2 id="example-title" class="sr">
          {t.resumeTitle}
        </h2>
        <div class="rp">
          {resume}
          <p>
            {example.person} {formatNote(example, t)}
          </p>
        </div>
      </section>

      <Band />

      <Lines example={example} t={t} locale={locale} lint={lint} />

      <section aria-labelledby="skills-title" class="s">
        <h2 id="skills-title">{t.skillsTitle}</h2>
        <p class="i">{rich(t.skillsIntro, { link: textLink(href(RELATED.jobMatch.href)) })}</p>
        <dl class="dr">
          {example.skills.map((group) => (
            <div>
              <dt>{group.label}</dt>
              <dd>{group.items.join(", ")}</dd>
            </div>
          ))}
          <div>
            <dt>{t.titlesLabel}</dt>
            <dd>{fmt(t.titles, { titles: example.titles.join(", ") })}</dd>
          </div>
        </dl>
      </section>

      <section aria-labelledby="tips-title" class="s">
        <h2 id="tips-title">{t.tipsTitle}</h2>
        <NoteRows notes={example.tips} />
      </section>

      <section aria-labelledby="mistakes-title" class="s">
        <h2 id="mistakes-title">{t.mistakesTitle}</h2>
        <NoteRows notes={example.mistakes} />
      </section>

      <section aria-labelledby="example-faq-title" class="s qa">
        <h2 id="example-faq-title">{product.common.questions}</h2>
        <FaqList items={example.faq} />
      </section>

      <Band />

      <section aria-labelledby="example-end-title" class="ce">
        <img src={assets.otto.point ?? ""} alt={t.otto} width="144" height="144" loading="lazy" />
        <h2 id="example-end-title">{t.closingTitle}</h2>
        <p>{t.closingText}</p>
        <StartButton locale={locale} example={example} label={t.start} />
        <p>{rich(t.blank, { link: textLink(href(ROUTES.studio)) })}</p>
      </section>

      <div class="s">
        <Related
          title={t.moreTitle}
          links={[
            ...related.map((other) => ({
              href: href(examplePath(other.slug)),
              title: exampleHeadlineIn(all, other),
              text: other.card,
            })),
            ...(await relatedIn(ctx, ["builder", "templates"])),
          ]}
        />
      </div>
    </div>
  );
  return renderGuide({
    ctx,
    meta: exampleMeta(all, example),
    route: EXAMPLE_ROUTE,
    assets,
    jsonLd: [crumbsJsonLd(crumbs, locale)],
    scripts: [guideScripts(assets).example],
    main,
  });
}
