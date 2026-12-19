import type { Metadata } from "next";
import { PricingPage } from "@/components/board/pricing-page";
import { homeJsonLdLocale } from "@/app/[lang]/(marketing)/_components/website-json-ld";
import { JsonLd } from "@/components/site/json-ld";
import { getLocalize, localizedMetadata, requirePublished } from "@/i18n/publish";
import { getLocale, getMessages, MessagesFor } from "@/i18n/server";
import { billingOffer } from "@/lib/billing/intervals";
import { appUrl } from "@/lib/env";
import { softwareJsonLd } from "@/lib/seo/json-ld";
import { BOARD_PATHS } from "@/lib/seo-pages/paths";

const PATH = BOARD_PATHS.pricing;

export async function generateMetadata(): Promise<Metadata> {
  const { pricing } = await getMessages("boardMeta");
  return localizedMetadata({ ...pricing, path: PATH });
}

export default async function Pricing() {
  await requirePublished(PATH);
  const [common, locale, href] = await Promise.all([
    getMessages("common"),
    getLocale(),
    getLocalize(),
  ]);
  const page = homeJsonLdLocale(locale, common.brand.description, href);
  return (
    <MessagesFor namespaces={["boardPricing", "promo"]}>
      <JsonLd data={softwareJsonLd(billingOffer(), appUrl(), page)} />
      <PricingPage />
    </MessagesFor>
  );
}
