import type { Metadata } from "next";
import { faqItems } from "@/components/marketing/product-copy";
import { toolPage } from "@/components/marketing/tool-page";
import { AI_RESUME_CHECK_PAGE } from "@/content/pages";
import { AiResumeCheckTool } from "@/features/tools/components/ai-resume-check/ai-resume-check-tool";
import en from "@/data/texts/en/ai-resume-check.json";
import { localizedMetadata, requirePublished } from "@/i18n/publish";
import { getLocale, getMessages } from "@/i18n/server";

const PATH = AI_RESUME_CHECK_PAGE.path;

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getMessages("aiResumeCheck");
  return localizedMetadata({ title: meta.title, description: meta.description, path: PATH });
}

export default async function AiResumeCheckPage() {
  await requirePublished(PATH);
  const [t, locale] = await Promise.all([getMessages("aiResumeCheck"), getLocale()]);
  return toolPage({
    id: "ai-resume-check",
    tool: "aiResumeCheck",
    path: PATH,
    t,
    privacy: t.tool.privacy,
    stage: <AiResumeCheckTool t={t.tool} locale={locale} />,
    faq: faqItems(en.faq, t.faq),
  });
}
