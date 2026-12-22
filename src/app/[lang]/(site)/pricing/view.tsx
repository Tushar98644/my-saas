import type { Metadata } from "next";
import { PricingPage } from "@/features/board/components/pro/pricing-page";
import { homeJsonLdLocale } from "@/components/marketing/website-json-ld";
import { JsonLd } from "@/components/site/json-ld";
import { getLocalize, localizedMetadata, requirePublished } from "@/i18n/publish";
import { getLocale, getMessages, MessagesFor } from "@/i18n/server";
import { billingOffer } from "@/features/billing/lib/intervals";
import { appUrl } from "@/lib/env";
import { softwareJsonLd } from "@/lib/seo/json-ld";
import { BOARD_PATHS } from "@/content/paths";
import { boardCounts } from "@/features/board/lib/first-jobs";
import { PRICES_USD, type BillingInterval } from "@/config/plans";
import { fmt } from "@/i18n/fmt";

const PATH = BOARD_PATHS.pricing;

export async function generateMetadata(): Promise<Metadata> {
  const { pricing } = await getMessages("boardMeta");
  const price = (period: BillingInterval) => `$${PRICES_USD.pro[period]}`;
  const prices = { week: price("week"), month: price("month"), threeMonths: price("3month") };
  return localizedMetadata({
    title: fmt(pricing.title, prices),
    description: fmt(pricing.description, prices),
    path: PATH,
  });
}

export default async function Pricing() {
  await requirePublished(PATH);
  const [common, locale, href, counts] = await Promise.all([
    getMessages("common"),
    getLocale(),
    getLocalize(),
    boardCounts(),
  ]);
  const page = homeJsonLdLocale(locale, common.brand.description, href);
  return (
    <MessagesFor namespaces={["boardPricing", "promo"]}>
      <JsonLd data={softwareJsonLd(billingOffer(), appUrl(), page)} />
      <PricingPage counts={counts} />
    </MessagesFor>
  );
}
