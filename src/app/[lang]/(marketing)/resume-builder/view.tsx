import type { Metadata } from "next";
import { IntentLink } from "@/components/site/intent-link";
import { JsonLd } from "@/components/site/json-ld";
import { ROUTES } from "@/components/site/routes";
import { TextLink } from "@/components/site/text-link";
import { siteButton } from "@/components/site/button";
import { Icon } from "@/components/site/icons";
import { k } from "@/components/site/kit";
import { toolFrame } from "@/components/site/tool-frame";
import { fmt } from "@/i18n/format";
import { getLocalize, isPublished, localizedMetadata, requirePublished } from "@/i18n/publish";
import { rich } from "@/i18n/rich";
import { getFormat, getLocale, getMessages } from "@/i18n/server";
import { trialOffered } from "@/features/billing/lib/intervals";
import { cardSource, FIRST_TRY } from "@/features/resume/components/formats/format-image-sources";
import { TEMPLATE_INFO } from "@/features/resume/lib/pdf/templates";
import { DEFAULT_TEMPLATE } from "@/features/resume/lib/schema";
import { examplesIn } from "@/content/locales/examples";
import { breadcrumbJsonLd } from "@/content/json-ld";
import { RESUME_BUILDER_PAGE, RESUME_EXAMPLES_PAGE } from "@/content/pages";
import { SEO_PATHS } from "@/content/paths";
import { appUrl } from "@/lib/env";
import { cn } from "@/lib/utils";
import { FaqColumns } from "@/components/marketing/faq-list";
import { Notes } from "@/components/marketing/feature-page";
import { NoteColumns } from "@/components/marketing/note-rows";
import { PlanCards } from "@/components/marketing/plan-card";
import { planCopy } from "@/components/marketing/plan-features";
import { priceCopy } from "@/components/marketing/price-copy";
import {
  PLAN_NAMES,
  productMeta,
  publishedRelated,
  relatedLinks,
} from "@/components/marketing/product-copy";
import { MoreTools, ToolClosing, ToolHero, ToolSection } from "@/components/marketing/section";
import { HERO_BUTTONS_CLASSES, RelatedLinks } from "@/components/marketing/guide-parts";
import { ExampleCards } from "@/components/marketing/example-cards";
import { builderContent } from "./content";

const PATH = RESUME_BUILDER_PAGE.path;

const SHOWN_EXAMPLES = 6;

// The page is built once, so it makes no job count claim a live count could outdate.
const NO_COUNT = { open: 0, matchable: 0 };

// A line under a section's title, before what the section holds.
const UNDER_TITLE = cn(k.body, "-mt-2 mb-4");

export async function generateMetadata(): Promise<Metadata> {
  const meta = productMeta(await getMessages("product"), await getFormat(), "builder");
  return localizedMetadata({ ...meta, path: PATH });
}

// What comes out: page 1 of a sample resume, cut off where the steps beside it end. On a phone its top is above them.
function SampleSheet({ alt }: { alt: string }) {
  return (
    <div className="relative max-lg:order-first max-lg:mb-10 max-lg:h-80 max-sm:h-52">
      <div
        className={cn(
          k.panel,
          "absolute top-0 left-0 aspect-[1200/1553] max-h-full w-full overflow-hidden",
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- already the right sizes and format */}
        <img
          {...cardSource(DEFAULT_TEMPLATE, FIRST_TRY)}
          sizes="(min-width: 1024px) 50vw, 100vw"
          alt={alt}
          loading="lazy"
          className="h-auto w-full"
        />
      </div>
    </div>
  );
}

export default async function ResumeBuilderPage() {
  await requirePublished(PATH);
  const t = await getMessages("product");
  const format = await getFormat();
  const href = await getLocalize();
  const pricing = await getMessages("pricing");
  const { imageAlt } = await getMessages("resumeTemplates");
  const prices = priceCopy(pricing, format);
  const page = t.builder;
  const content = builderContent(page, format, href, prices);
  const locale = await getLocale();
  const frame = await toolFrame(locale, "resumeBuilder");
  // Shown only where the examples are published, in that language.
  const examples = (await isPublished(locale, SEO_PATHS.resumeExamples))
    ? await examplesIn(locale)
    : null;
  // Not the job match check: it is in the steps and among the tools.
  const related = await publishedRelated(["examples", "templates", "ats", "compare"]);
  const month = pricing.plans.period.month;
  const crumbs = [
    { name: t.common.home, path: href(ROUTES.home) },
    { name: page.crumb, path: href(PATH) },
  ];
  return (
    <>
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
                  variant: "ghost",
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
      <div className="container-page flex flex-col gap-14 pt-8 pb-16 max-sm:gap-10 max-sm:pt-5 max-sm:pb-12">
        <div className="grid gap-x-12 lg:grid-cols-2">
          <ToolSection id="steps-title" title={page.stepsTitle}>
            <p className={UNDER_TITLE}>{page.stepsIntro}</p>
            <Notes notes={content.steps} numbered />
          </ToolSection>
          <SampleSheet alt={fmt(imageAlt, { name: TEMPLATE_INFO[DEFAULT_TEMPLATE].name })} />
        </div>

        {examples ? (
          <ToolSection id="examples-title" title={page.examplesTitle}>
            <p className={UNDER_TITLE}>
              {rich(
                page.examplesIntro,
                {
                  link: (chunk) => (
                    <TextLink href={href(RESUME_EXAMPLES_PAGE.path)}>{chunk}</TextLink>
                  ),
                },
                { count: format.number(examples.length) },
              )}
            </p>
            <ExampleCards
              examples={examples.slice(0, SHOWN_EXAMPLES)}
              href={href}
              className="max-sm:[&>li:nth-child(n+5)]:hidden"
            />
          </ToolSection>
        ) : null}

        <ToolSection id="who-title" title={page.audiencesTitle}>
          <NoteColumns notes={content.audiences} />
        </ToolSection>

        <ToolSection id="plans-title" title={fmt(page.plans.title, { pro: PLAN_NAMES.pro })}>
          <p className={UNDER_TITLE}>
            {fmt(page.plans.intro, { pro: PLAN_NAMES.pro, price: prices.fromPrice() })}
          </p>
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
                copy: planCopy(pricing, format, "pro", "month", NO_COUNT),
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
                note: trialOffered() ? prices.trialHeadline() : page.plans.cancelAnytime,
              },
            ]}
          />
        </ToolSection>

        <ToolSection id="india-title" title={page.indiaTitle}>
          <p className={UNDER_TITLE}>{page.indiaIntro}</p>
          <FaqColumns
            items={content.india.map(({ title, text }) => ({ question: title, answer: text }))}
          />
        </ToolSection>

        <ToolSection id="builder-faq-title" title={t.common.questions}>
          <FaqColumns items={content.faq} />
        </ToolSection>

        <ToolClosing
          titleId="builder-end-title"
          title={page.closing.title}
          art={page.closing.otto}
          note={page.closing.note}
          href={href(ROUTES.studio)}
          action={page.closing.cta}
          variant="primary"
        />
        <MoreTools frame={frame} />
        <RelatedLinks
          title={t.common.keepReading}
          links={relatedLinks(t.related, format, href, related)}
        />
      </div>
    </>
  );
}
