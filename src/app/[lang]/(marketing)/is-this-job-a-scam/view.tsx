import type { Metadata } from "next";
import { faqItems } from "@/components/marketing/product-copy";
import { toolPage } from "@/components/marketing/tool-page";
import { SCAM_CHECK_PAGE } from "@/content/pages";
import { ScamCheckTool } from "@/features/tools/components/scam-check/scam-check-tool";
import en from "@/data/texts/en/scam-check.json";
import { localizedMetadata, requirePublished } from "@/i18n/publish";
import { getLocale, getMessages } from "@/i18n/server";

const PATH = SCAM_CHECK_PAGE.path;

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getMessages("scamCheck");
  return localizedMetadata({ title: meta.title, description: meta.description, path: PATH });
}

export default async function ScamCheckPage() {
  await requirePublished(PATH);
  const [t, locale] = await Promise.all([getMessages("scamCheck"), getLocale()]);
  return toolPage({
    id: "scam-check",
    tool: "scamCheck",
    path: PATH,
    t,
    stage: <ScamCheckTool t={t.tool} locale={locale} />,
    faq: faqItems(en.faq, t.faq),
    extension: true,
  });
}
