import type { Metadata } from "next";
import k from "@/components/site-v2/kit.module.css";
import { Otto } from "@/components/mascot/otto";
import { OttoNote } from "@/components/mascot/otto-note";
import { PromoNote } from "@/components/pricing/promo-note";
import { JsonLd } from "@/components/site/json-ld";
import { ROUTES } from "@/components/site/routes";
import { PAID_PLANS } from "@/config/plans";
import { fmt } from "@/i18n/format";
import { getLocalize, localizedMetadata, requirePublished } from "@/i18n/publish";
import { getFormat, getLocale, getMessages } from "@/i18n/server";
import { billingOffer, creditOffered, trialOffered } from "@/lib/billing/intervals";
import { appUrl } from "@/lib/env";
import { loadJobCounts } from "@/lib/job-feed/live-counts";
import { faqJsonLd, softwareJsonLd } from "@/lib/seo/json-ld";
import { cn } from "@/lib/utils";
import { displayItalic } from "../_components/display-italic";
import { FaqList, faqEntries } from "../_components/faq-list";
import { plansOnSale } from "../_components/plan-features";
import { creditCopy, priceCopy } from "../_components/price-copy";
import { PricingPlans } from "../_components/pricing-plans";
import { SECTION_TITLE_CLASSES } from "../_components/section";
import { ClosingPanel } from "./_components/closing-panel";
import { PlanTable } from "./_components/plan-table";
import { pricingMeta } from "./_components/pricing-meta";
import { billingFaq } from "./billing-faq";

export async function generateMetadata(): Promise<Metadata> {
  const meta = pricingMeta(await getMessages("pricing"), await getFormat(), trialOffered());
  return localizedMetadata({ ...meta, path: ROUTES.pricing });
}

// Kept a day: its job counts are the day's (live-counts.ts) and the rest is fixed per deploy, so hourly
// rebuilds only cost CPU and invocations on the free plan. The ingest drops it with the jobs cache. A failed
// count read shows the round counts every plan card falls back to (counts.ts), which are fine to keep a day.
export const revalidate = 86400;

export default async function PricingPage() {
  await requirePublished(ROUTES.pricing);
  const t = await getMessages("pricing");
  const common = await getMessages("common");
  const promo = await getMessages("promo");
  const { brand } = common;
  const locale = await getLocale();
  const format = await getFormat();
  const href = await getLocalize();
  const offer = billingOffer();
  const jobCounts = await loadJobCounts();
  const trial = trialOffered();
  const plans = plansOnSale(offer);
  const renewals = [...new Set(PAID_PLANS.flatMap((plan) => offer[plan]))];
  const credit = creditOffered();
  const faq = billingFaq(t, format, href, credit);
  const cards = { prices: t.prices, features: t.features, plans: t.plans, copy: t.copy };
  const page = t.page;
  const jsonLd = {
    language: locale,
    description: brand.description,
    home: href(ROUTES.home),
    pricing: href(ROUTES.pricing),
  };
  return (
    <>
      <JsonLd data={softwareJsonLd(offer, appUrl(), jsonLd)} />
      <JsonLd data={faqJsonLd(faqEntries(faq), locale)} />
      <div className="container-page pb-20 sm:pb-24">
        <div className={cn(k.hero, k.heroCenter, "mx-auto max-w-3xl pb-12 sm:pb-14")}>
          <h1 className={k.h1}>
            {page.title} <em className={cn("block", displayItalic.className)}>{page.titleEm}</em>
          </h1>
          <p className={k.lead}>{page.intro}</p>
          <PromoNote t={promo} locale={locale} className="max-w-xl" />
        </div>

        <PricingPlans
          t={cards}
          locale={locale}
          termsHref={href(ROUTES.terms)}
          offer={offer}
          trial={trial}
          headingAs="h2"
          otto={<Otto pose="point" size={96} title={common.otto} />}
          jobCounts={jobCounts}
          className="mx-auto max-w-6xl"
        />
        <OttoNote
          size="sm"
          live={false}
          message={page.otto}
          className="mx-auto mt-10 w-fit max-w-xl"
        />
        <p className={cn(k.note, "mt-6 text-center text-pretty")}>
          {fmt(page.footnote, { periods: priceCopy(t, format).renewalPeriods(renewals) })}
        </p>
        {credit ? (
          <p className={cn(k.note, "mt-2 text-center text-pretty")}>
            {creditCopy(t.credit, format).pricingLine()}
          </p>
        ) : null}
      </div>

      <FrameGap />
      <PlanTable
        t={t.table}
        format={format}
        plans={plans}
        className="container-page py-20 sm:py-24"
      />

      <FrameGap />
      <section
        aria-labelledby="billing-faq-title"
        className="container-page grid gap-10 py-20 sm:py-24 lg:grid-cols-3 lg:gap-16"
      >
        <h2 id="billing-faq-title" className={SECTION_TITLE_CLASSES}>
          {page.billingQuestions}
        </h2>
        <FaqList items={faq} className="lg:col-span-2" />
      </section>

      <ClosingPanel
        t={cards}
        locale={locale}
        studioLabel={page.closingStudio}
        offer={offer}
        trial={trial}
        before={<FrameGap />}
        className="container-page py-20 sm:py-24"
      />
    </>
  );
}

// The home page's hatched band between sections, ruled across the side rails.
function FrameGap() {
  return <div aria-hidden="true" className={cn(k.fr, k.top, k.gap, k.hatch, k.xr)} />;
}
