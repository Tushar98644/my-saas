import type { Metadata } from "next";
import { faqItems } from "@/components/marketing/product-copy";
import { toolPage } from "@/components/marketing/tool-page";
import { TWO_WEEKS_NOTICE_PAGE } from "@/content/pages";
import { ResignationLetterTool } from "@/features/tools/components/resignation-letter/resignation-letter-tool";
import en from "@/data/texts/en/resignation-letter.json";
import { localizedMetadata, requirePublished } from "@/i18n/publish";
import { getLocale, getMessages } from "@/i18n/server";

const PATH = TWO_WEEKS_NOTICE_PAGE.path;

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = (await getMessages("resignationLetter")).twoWeeks;
  return localizedMetadata({ title: meta.title, description: meta.description, path: PATH });
}

export default async function TwoWeeksNoticePage() {
  await requirePublished(PATH);
  const [t, locale] = await Promise.all([getMessages("resignationLetter"), getLocale()]);
  const { title, titleEm, intro, faq } = t.twoWeeks;
  return toolPage({
    id: "two-weeks",
    tool: "twoWeeksNotice",
    path: PATH,
    t: { ...t, title, titleEm, intro },
    privacy: t.privacy,
    stage: <ResignationLetterTool t={t.tool} words={t.letter} locale={locale} startInDays={14} />,
    faq: [...faqItems(en.twoWeeks.faq, faq), ...faqItems(en.faq, t.faq)],
  });
}
