import type { Metadata } from "next";
import { faqItems } from "@/components/marketing/product-copy";
import { toolPage } from "@/components/marketing/tool-page";
import { NOTICE_PERIOD_PAGE } from "@/content/pages";
import { NoticePeriodTool } from "@/features/tools/components/notice-period/notice-period-tool";
import en from "@/data/texts/en/notice-period.json";
import { localizedMetadata, requirePublished } from "@/i18n/publish";
import { getLocale, getMessages } from "@/i18n/server";

const PATH = NOTICE_PERIOD_PAGE.path;

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getMessages("noticePeriod");
  return localizedMetadata({ title: meta.title, description: meta.description, path: PATH });
}

export default async function NoticePeriodPage() {
  await requirePublished(PATH);
  const [t, locale] = await Promise.all([getMessages("noticePeriod"), getLocale()]);
  return toolPage({
    id: "notice-period",
    tool: "noticePeriod",
    path: PATH,
    t,
    privacy: t.privacy,
    stage: <NoticePeriodTool t={t.tool} locale={locale} />,
    faq: faqItems(en.faq, t.faq),
  });
}
