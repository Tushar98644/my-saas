import type { Metadata } from "next";
import { Otto } from "@/components/mascot/otto";
import { IntentLink } from "@/components/site/intent-link";
import { ROUTES } from "@/components/site/routes";
import { TextLink } from "@/components/site/text-link";
import { siteButton } from "@/components/site/button";
import { Icon } from "@/components/site/icons";
import { k } from "@/components/site/kit";
import { toolFrame } from "@/components/site/tool-frame";
import { fmt } from "@/i18n/format";
import type { Format } from "@/i18n/intl";
import type { Localize } from "@/i18n/pages";
import { getLocalize, isPublished, localizedMetadata, requirePublished } from "@/i18n/publish";
import { rich } from "@/i18n/rich";
import { getFormat, getLocale, getMessages } from "@/i18n/server";
import { trialOffered } from "@/features/billing/lib/intervals";
import type { RoleExample } from "@/content/examples";
import { examplesIn } from "@/content/locales/examples";
import { RESUME_BUILDER_PAGE, RESUME_EXAMPLES_PAGE } from "@/content/pages";
import { SEO_PATHS } from "@/content/paths";
import { cn } from "@/lib/utils";
import { displayItalic } from "@/components/marketing/display-italic";
import { FaqList } from "@/components/marketing/faq-list";
import { NoteRows } from "@/components/marketing/note-rows";
import { PLANS_PANEL, PlanCard } from "@/components/marketing/plan-card";
import { planCopy } from "@/components/marketing/plan-features";
import { priceCopy, type PriceCopy, type PricingMessages } from "@/components/marketing/price-copy";
import {
  PLAN_NAMES,
  productMeta,
  publishedRelated,
  relatedLinks,
  type ProductMessages,
} from "@/components/marketing/product-copy";
import { MoreTools, ToolArt } from "@/components/marketing/section";
import {
  Band,
  Breadcrumbs,
  H2_CLASSES,
  HERO_ACTIONS_CLASSES,
  HERO_BUTTONS_CLASSES,
  INTRO_CLASSES,
  PAGE_CLASSES,
  PageIntro,
  RelatedLinks,
} from "@/components/marketing/guide-parts";
import { ExampleCards } from "@/components/marketing/example-cards";
import { builderContent } from "./content";

const PATH = RESUME_BUILDER_PAGE.path;

const SHOWN_EXAMPLES = 6;

// The page is built once, so it makes no job count claim a live count could outdate.
const NO_COUNT = { open: 0, matchable: 0 };

type BuilderMessages = ProductMessages["builder"];

export async function generateMetadata(): Promise<Metadata> {
  const meta = productMeta(await getMessages("product"), await getFormat(), "builder");
  return localizedMetadata({ ...meta, path: PATH });
}

function Plans({
  t,
  pricing,
  format,
  href,
  prices,
}: {
  t: BuilderMessages["plans"];
  pricing: PricingMessages;
  format: Format;
  href: Localize;
  prices: PriceCopy;
}) {
  const month = pricing.plans.period.month;
  return (
    <section aria-labelledby="plans-title" className="mt-16">
      <h2 id="plans-title" className={H2_CLASSES}>
        {fmt(t.title, { pro: PLAN_NAMES.pro })}
      </h2>
      <p className={INTRO_CLASSES}>
        {fmt(t.intro, { pro: PLAN_NAMES.pro, price: prices.fromPrice() })}
      </p>
      <div className={cn("mt-8", PLANS_PANEL)}>
        <PlanCard
          planId="free"
          copy={planCopy(pricing, format, "free")}
          price={{ amount: prices.usd(0), period: month.short, spoken: pricing.plans.free }}
          cta={{ href: href(ROUTES.studio), label: t.freeCta, primary: true }}
          notes={[t.freeNote]}
        />
        <PlanCard
          planId="pro"
          copy={planCopy(pricing, format, "pro", "month", NO_COUNT)}
          price={{
            amount: prices.planPrice("pro", "month"),
            period: month.short,
            spoken: month.spoken,
          }}
          cta={{
            href: href(ROUTES.pricing),
            label: fmt(t.paidCta, { pro: PLAN_NAMES.pro }),
            primary: false,
          }}
          notes={[trialOffered() ? prices.trialHeadline() : t.cancelAnytime]}
        />
      </div>
    </section>
  );
}

function ClosingPanel({ t, href }: { t: BuilderMessages["closing"]; href: Localize }) {
  return (
    <section aria-labelledby="builder-end-title" className={k.cta}>
      <Otto pose="read" size={144} title={t.otto} className={k.ctaOtto} />
      <h2 id="builder-end-title" className={cn(k.h2, k.ctaTitle)}>
        {t.title}
      </h2>
      <IntentLink
        href={href(ROUTES.studio)}
        className={siteButton({ size: "lg", className: k.ctaAction })}
      >
        {t.cta}
        <Icon name="arrow" />
      </IntentLink>
      <p className={cn(k.ctaNote, "text-subtle")}>{t.note}</p>
    </section>
  );
}

// Shown only where the examples are published, in that language.
function Examples({
  t,
  format,
  href,
  examples,
}: {
  t: BuilderMessages;
  format: Format;
  href: Localize;
  examples: readonly RoleExample[];
}) {
  const all = (chunk: string) => (
    <TextLink href={href(RESUME_EXAMPLES_PAGE.path)}>{chunk}</TextLink>
  );
  return (
    <section aria-labelledby="examples-title" className="mt-16">
      <h2 id="examples-title" className={H2_CLASSES}>
        {t.examplesTitle}
      </h2>
      <p className={INTRO_CLASSES}>
        {rich(t.examplesIntro, { link: all }, { count: format.number(examples.length) })}
      </p>
      <ExampleCards examples={examples.slice(0, SHOWN_EXAMPLES)} href={href} className="mt-8" />
    </section>
  );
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
  const examples = await isPublished(locale, SEO_PATHS.resumeExamples);
  const related = await publishedRelated(["examples", "templates", "jobMatch", "ats", "compare"]);
  return (
    <div className={PAGE_CLASSES}>
      <Breadcrumbs
        back={frame.back}
        language={locale}
        label={t.common.breadcrumb}
        crumbs={[
          { name: t.common.home, path: href(ROUTES.home) },
          { name: page.crumb, path: href(PATH) },
        ]}
      />
      <PageIntro
        art={<ToolArt src={frame.art} />}
        eyebrow={page.eyebrow}
        title={
          <>
            {page.title} <em className={displayItalic.className}>{page.titleEm}</em>
          </>
        }
      >
        <p>{page.intro}</p>
      </PageIntro>
      <div className={cn(HERO_ACTIONS_CLASSES, HERO_BUTTONS_CLASSES)}>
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
            className={siteButton({ variant: "ghost", size: "lg", className: "w-full sm:w-auto" })}
          >
            {page.seeExamples}
          </IntentLink>
        ) : null}
      </div>

      <Band />

      <section aria-labelledby="steps-title">
        <h2 id="steps-title" className={H2_CLASSES}>
          {page.stepsTitle}
        </h2>
        <p className={INTRO_CLASSES}>{page.stepsIntro}</p>
        <NoteRows notes={content.steps} numbered className="mt-8" />
      </section>

      <Plans t={page.plans} pricing={pricing} format={format} href={href} prices={prices} />

      <section aria-labelledby="who-title" className="mt-16">
        <h2 id="who-title" className={H2_CLASSES}>
          {page.audiencesTitle}
        </h2>
        <NoteRows notes={content.audiences} className="mt-8" />
      </section>

      <section aria-labelledby="india-title" className="mt-16">
        <h2 id="india-title" className={H2_CLASSES}>
          {page.indiaTitle}
        </h2>
        <p className={INTRO_CLASSES}>{page.indiaIntro}</p>
        <NoteRows notes={content.india} className="mt-8" />
      </section>

      {examples ? (
        <Examples t={page} format={format} href={href} examples={await examplesIn(locale)} />
      ) : null}

      <section
        aria-labelledby="builder-faq-title"
        className="mt-16 grid gap-x-10 gap-y-4 lg:grid-cols-[260px_minmax(0,1fr)]"
      >
        <h2 id="builder-faq-title" className={H2_CLASSES}>
          {t.common.questions}
        </h2>
        <FaqList items={content.faq} />
      </section>

      <Band />

      <ClosingPanel t={page.closing} href={href} />

      <MoreTools frame={frame} className="mt-16" />

      <RelatedLinks
        className="mt-16"
        title={t.common.keepReading}
        links={relatedLinks(t.related, format, href, related)}
      />
    </div>
  );
}
