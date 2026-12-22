import type { Metadata } from "next";
import { faqItems } from "@/components/marketing/product-copy";
import { toolPage } from "@/components/marketing/tool-page";
import { RESIGNATION_LETTER_PAGE } from "@/content/pages";
import { ResignationLetterTool } from "@/features/tools/components/resignation-letter/resignation-letter-tool";
import en from "@/data/texts/en/resignation-letter.json";
import { localizedMetadata, requirePublished } from "@/i18n/publish";
import { getLocale, getMessages } from "@/i18n/server";

const PATH = RESIGNATION_LETTER_PAGE.path;

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getMessages("resignationLetter");
  return localizedMetadata({ title: meta.title, description: meta.description, path: PATH });
}

export default async function ResignationLetterPage() {
  await requirePublished(PATH);
  const [t, locale] = await Promise.all([getMessages("resignationLetter"), getLocale()]);
  return toolPage({
    id: "resignation-letter",
    tool: "resignationLetter",
    path: PATH,
    t,
    privacy: t.privacy,
    stage: <ResignationLetterTool t={t.tool} words={t.letter} locale={locale} />,
    faq: faqItems(en.faq, t.faq),
  });
}
