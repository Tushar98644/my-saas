import type { Metadata } from "next";
import { IntentLink } from "@/components/site/intent-link";
import { JsonLd } from "@/components/site/json-ld";
import { ROUTES } from "@/components/site/routes";
import { TextLink } from "@/components/site/text-link";
import { siteButton } from "@/components/site/button";
import { Icon } from "@/components/site/icons";
import { toolFrame } from "@/components/site/tool-frame";
import { fmt } from "@/i18n/format";
import { getLocalize, isPublished, localizedMetadata, requirePublished } from "@/i18n/publish";
import { rich } from "@/i18n/rich";
import { getFormat, getLocale, getMessages } from "@/i18n/server";
import { examplesIn } from "@/content/locales/examples";
import { breadcrumbJsonLd } from "@/content/json-ld";
import { RESUME_BUILDER_PAGE, RESUME_EXAMPLES_PAGE } from "@/content/pages";
import { examplePath, SEO_PATHS } from "@/content/paths";
import { contentLangOf } from "@/i18n/languages";
import { appUrl } from "@/lib/env";
import { cn } from "@/lib/utils";
import { FaqList } from "@/components/marketing/faq-list";
import { TOOL_COLUMNS } from "@/components/marketing/feature-page";
import { lineCheckNote } from "@/components/marketing/line-check";
import { BandCard, NoteCard } from "@/components/marketing/note-rows";
import { PlanCards } from "@/components/marketing/plan-card";
import { planCopy } from "@/components/marketing/plan-features";
import { priceCopy } from "@/components/marketing/price-copy";
import {
  PLAN_NAMES,
  productMeta,
  publishedRelated,
  relatedLinks,
} from "@/components/marketing/product-copy";
import {
  MoreTools,
  TOOL_BODY,
  ToolClosing,
  ToolHero,
  ToolQuestions,
} from "@/components/marketing/section";
import { PAINT_CLASS } from "@/components/site/tool-art";
import { HERO_BUTTONS_CLASSES, RelatedLinks } from "@/components/marketing/guide-parts";
import { builderContent } from "./content";
import { SampleStudio } from "./sample-studio";

const PATH = RESUME_BUILDER_PAGE.path;

const SHOWN_EXAMPLES = 6;

// The page is built once, so it makes no job count claim a live count could outdate.
const NO_COUNT = { open: 0, matchable: 0 };

export async function generateMetadata(): Promise<Metadata> {
  const meta = productMeta(await getMessages("product"), await getFormat(), "builder");
  return localizedMetadata({ ...meta, path: PATH });
}

export default async function ResumeBuilderPage() {
  await requirePublished(PATH);
  const t = await getMessages("product");
  const format = await getFormat();
  const href = await getLocalize();
  const pricing = await getMessages("pricing");
  const prices = priceCopy(pricing, format);
  const page = t.builder;
  const content = builderContent(page, format, href, prices);
  const locale = await getLocale();
  const frame = await toolFrame(locale, "resumeBuilder");
  const allExamples = await examplesIn(locale);
  const examples = (await isPublished(locale, SEO_PATHS.resumeExamples)) ? allExamples : null;
  const sample = allExamples[0]!;
  const lines = (await getMessages("bulletChecker")).tool;
  const { results: checks } = await getMessages("fileChecks");
  const related = await publishedRelated(["examples", "templates", "ats", "compare"]);
  const month = pricing.plans.period.month;
  const crumbs = [
    { name: t.common.home, path: href(ROUTES.home) },
    { name: page.crumb, path: href(PATH) },
  ];
  return (
    <div className={PAINT_CLASS[frame.paint]}>
      <JsonLd data={breadcrumbJsonLd(crumbs, appUrl(), locale)} />
      <ToolHero
        frame={frame}
        eyebrow={page.eyebrow}
        privacy={page.privacy}
        title={page.title}
        titleEm={page.titleEm}
        actions={
          <div className={cn(HERO_BUTTONS_CLASSES, "mt-5")}>
            <IntentLink
              href={href(ROUTES.studio)}
              className={siteButton({ size: "lg", className: "w-full sm:w-auto" })}
            >
              {page.action}
              <Icon name="arrow" />
            </IntentLink>
            {examples ? (
              <IntentLink
                href={href(RESUME_EXAMPLES_PAGE.path)}
                className={siteButton({
                  variant: "quiet",
                  size: "lg",
                  className: "w-full sm:w-auto",
                })}
              >
                {page.seeExamples}
              </IntentLink>
            ) : null}
          </div>
        }
      >
        {page.intro}
      </ToolHero>
      <div className={cn("container-page", TOOL_BODY)}>
        <SampleStudio
          example={sample}
          lang={contentLangOf(locale) ?? "en"}
          t={{
            example: lines.example,
            before: lines.result.example.before,
            after: lines.result.example.after,
            note: lineCheckNote(sample.lines[0]!.weak, locale, await getMessages("lint")),
            checks: [
              checks.textReadable.title,
              checks.emailFound.title,
              checks.sectionsFound.title,
              checks.singleColumn.title,
            ],
          }}
        />

        <div className={cn(examples && TOOL_COLUMNS)}>
          <NoteCard
            id="steps-title"
            title={page.stepsTitle}
            intro={page.stepsIntro}
            notes={content.steps}
            numbered
          />
          {examples ? (
            <BandCard
              id="examples-title"
              title={page.examplesTitle}
              intro={rich(
                page.examplesIntro,
                {
                  link: (chunk) => (
                    <TextLink href={href(RESUME_EXAMPLES_PAGE.path)}>{chunk}</TextLink>
                  ),
                },
                { count: format.number(examples.length) },
              )}
            >
              <ul role="list" className="grid flex-1 auto-rows-fr divide-y divide-border">
                {examples.slice(0, SHOWN_EXAMPLES).map((example) => (
                  <li key={example.slug}>
                    <IntentLink
                      href={href(examplePath(example.slug))}
                      className="group flex h-full items-center justify-between gap-4 px-7 py-3.5 transition-colors duration-150 hover:bg-(--surface-2) focus-visible:outline-2 focus-visible:-outline-offset-3 focus-visible:outline-accent max-sm:px-4.5"
                    >
                      <span className="grid gap-0.5">
                        <b className="text-[16px]/6 font-semibold text-ink decoration-1 underline-offset-3 group-hover:underline">
                          {example.role}
                        </b>
                        <span className="text-[14.5px]/[1.45] text-pretty text-muted">
                          {example.card}
                        </span>
                      </span>
                      <Icon
                        name="arrow"
                        className="flex-none text-subtle transition-[translate,color] group-hover:translate-x-0.5 group-hover:text-ink"
                      />
                    </IntentLink>
                  </li>
                ))}
              </ul>
            </BandCard>
          ) : null}
        </div>

        <NoteCard id="who-title" title={page.audiencesTitle} notes={content.audiences} columns />

        <BandCard
          id="plans-title"
          title={fmt(page.plans.title, { pro: PLAN_NAMES.pro })}
          intro={fmt(page.plans.intro, { pro: PLAN_NAMES.pro, price: prices.fromPrice() })}
        >
          <PlanCards
            plans={[
              {
                planId: "free",
                copy: planCopy(pricing, format, "free"),
                price: { amount: prices.usd(0), period: month.short, spoken: pricing.plans.free },
                cta: { href: href(ROUTES.studio), label: page.plans.freeCta, primary: true },
                note: page.plans.freeNote,
              },
              {
                planId: "pro",
                copy: planCopy(pricing, format, "pro", NO_COUNT),
                price: {
                  amount: prices.planPrice("pro", "month"),
                  period: month.short,
                  spoken: month.spoken,
                },
                cta: {
                  href: href(ROUTES.pricing),
                  label: fmt(page.plans.paidCta, { pro: PLAN_NAMES.pro }),
                  primary: false,
                },
                note: page.plans.cancelAnytime,
              },
            ]}
          />
        </BandCard>

        <BandCard id="india-title" title={page.indiaTitle} intro={page.indiaIntro}>
          <FaqList
            items={content.india.map(({ title, text }) => ({ question: title, answer: text }))}
            className="border-t-0 px-7 *:last:border-b-0 max-sm:px-4.5"
          />
        </BandCard>

        <ToolQuestions id="builder-faq-title" title={t.common.questions} items={content.faq}>
          <ToolClosing
            titleId="builder-end-title"
            title={page.closing.title}
            art={page.closing.otto}
            note={page.closing.note}
            href={href(ROUTES.studio)}
            action={page.closing.cta}
            variant="primary"
          />
        </ToolQuestions>
        <MoreTools frame={frame} />
        <RelatedLinks
          title={t.common.keepReading}
          links={relatedLinks(t.related, format, href, related)}
        />
      </div>
    </div>
  );
}
