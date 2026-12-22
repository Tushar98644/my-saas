/** @jsxImportSource @/lean */
// The resume examples (/resume-examples and one page per role) as plain HTML, as the App Router pages printed them,
// written to public/_l/p by scripts/site-build/lean-build.ts (docs/page-weight/REPORT.md 5, wave 4). The resume itself is drawn
// at build time by ResumeWeb, from the same layout and themes as the PDF.
import { createElement } from "react";
import { ResumeWeb } from "@/features/resume/components/web/resume-web";
import { toolFrame } from "@/components/site/tool-frame";
import { ROUTES } from "@/components/site/routes";
import { PLANS, resumeLimit } from "@/config/plans";
import type { Locale } from "@/i18n/config";
import { fmt } from "@/i18n/fmt";
import { loadMessages, type Messages } from "@/i18n/messages";
import en from "@/data/texts/en/resume-examples.json";
import { isProTemplate, TEMPLATE_INFO } from "@/features/resume/lib/pdf/templates";
import { DEFAULT_TEMPLATE, TEMPLATE_IDS } from "@/features/resume/lib/schema";
import { exampleResume, relatedExamples, type RoleExample } from "@/content/examples";
import { examplesIn } from "@/content/locales/examples";
import { RELATED, RESUME_EXAMPLES_PAGE } from "@/content/pages";
import { examplePath, SEO_PATHS } from "@/content/paths";
import { exampleHeadlineIn, exampleMeta, examplesIndexMeta } from "@/components/marketing/seo-copy";
import { lineCheckNote } from "@/components/marketing/line-check";
import type { LeanAssets } from "../assets";
import { Fragment, raw, type Html } from "../jsx-runtime";
import { LOGO } from "@/lib/assets/logo";
import { MoreTools, ToolClosing, ToolHead } from "../tool-parts";
import {
  crumbsJsonLd,
  Em,
  FaqColumns,
  guideContext,
  leanFile,
  LinkCards,
  Related,
  relatedIn,
  renderGuide,
  rich,
  textLink,
  type LeanNote,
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
// (src/features/studio/components/example-param.tsx), and src/lean/client/example.ts follows it.
function studioExampleHref(locale: Locale, slug: string): string {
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
    <button type="button" class="b p" data-h={studioExampleHref(locale, example.slug)}>
      {label}
      <span class="sr">: {example.role}</span>
    </button>
  );
}

// Short notes in hairline rows (Notes in components/marketing/feature-page.tsx). `two`: in the page's two halves.
function Notes({ notes, two = false }: { notes: readonly LeanNote[]; two?: boolean }): Html {
  return (
    <ul role="list" class={two ? "nl d" : "nl"}>
      {notes.map((note) => (
        <li>
          <h3>{note.title}</h3>
          <p>{note.text}</p>
        </li>
      ))}
    </ul>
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
    title: fmt(t.how[key].title, values),
    text: rich(
      t.how[key].text,
      key === "skills" ? { link: textLink(href(SEO_PATHS.jobMatch)) } : {},
      values,
    ),
  }));
  const main = (
    <Fragment>
      <ToolHead
        back={frame.back}
        art={frame.art}
        title={
          <Fragment>
            {t.title} <Em>{fmt(t.titleEm, { count: format.number(examples.length) })}</Em>
          </Fragment>
        }
        lead={t.intro}
        free={t.eyebrow}
        facts={t.facts}
      />
      <div class="qc">
        <section aria-labelledby="examples-title">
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
        <section aria-labelledby="how-made-title">
          <h2 id="how-made-title">{t.howTitle}</h2>
          <Notes two notes={how} />
        </section>
        <ToolClosing
          otto={assets.otto.read}
          alt=""
          title={t.ctaTitle}
          note={rich(t.ctaText, { link: textLink(href(ROUTES.studio)) })}
        >
          <a class="b g" href={href(SEO_PATHS.jobMatch)}>
            {product.common.checkButtons.match}
          </a>
        </ToolClosing>
        <MoreTools frame={frame} />
        <Related
          title={product.common.keepReading}
          links={await relatedIn(ctx, ["builder", "templates", "ats"])}
        />
      </div>
    </Fragment>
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

// The resume (ResumeWeb) drawn once at build time, its few utility classes swapped for site.css's:
// the page column (.rv), the sr-only name heading and the right-hand dates from sm up.
async function resumeHtml(example: RoleExample): Promise<Html> {
  const { renderToStaticMarkup } = await import("react-dom/server");
  const markup = renderToStaticMarkup(
    createElement(ResumeWeb, { resume: exampleResume(example, 0) }),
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
      <p>{t.linesIntro}</p>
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
    </section>
  );
}

export async function renderExample(
  locale: Locale,
  example: RoleExample,
  assets: LeanAssets,
): Promise<string> {
  const [ctx, all, lint, examples, resume, frame] = await Promise.all([
    guideContext(locale),
    loadMessages(locale, "resumeExamples"),
    loadMessages(locale, "lint"),
    examplesIn(locale),
    resumeHtml(example),
    toolFrame(locale, "resumeExamples"),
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
    <Fragment>
      <ToolHead
        back={{ href: href(RESUME_EXAMPLES_PAGE.path), label: all.crumb }}
        art={frame.art}
        title={exampleHeadlineIn(all, example)}
        lead={example.intro}
        free={t.eyebrow}
        facts={t.startNote}
      >
        <StartButton locale={locale} example={example} label={t.start} />
      </ToolHead>
      <div class="qc">
        <div class="rx">
          <section aria-labelledby="example-title">
            <h2 id="example-title" class="sr">
              {t.resumeTitle}
            </h2>
            {resume}
            <p class="nn">
              {example.person} {formatNote(example, t)}
            </p>
          </section>
          <section aria-labelledby="skills-title">
            <h2 id="skills-title">{t.skillsTitle}</h2>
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
            <p class="nn">{rich(t.skillsIntro, { link: textLink(href(RELATED.jobMatch.href)) })}</p>
          </section>
        </div>

        <Lines example={example} t={t} locale={locale} lint={lint} />

        <div class="hv">
          <section aria-labelledby="tips-title">
            <h2 id="tips-title">{t.tipsTitle}</h2>
            <Notes notes={example.tips} />
          </section>
          <section aria-labelledby="mistakes-title">
            <h2 id="mistakes-title">{t.mistakesTitle}</h2>
            <Notes notes={example.mistakes} />
          </section>
        </div>

        <section aria-labelledby="example-faq-title">
          <h2 id="example-faq-title">{product.common.questions}</h2>
          <FaqColumns items={example.faq} />
        </section>

        <ToolClosing
          otto={assets.otto.point}
          alt={t.otto}
          title={t.closingTitle}
          note={
            <Fragment>
              {t.closingText} {rich(t.blank, { link: textLink(href(ROUTES.studio)) })}
            </Fragment>
          }
        >
          <StartButton locale={locale} example={example} label={t.start} />
        </ToolClosing>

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
    </Fragment>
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
