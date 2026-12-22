import type { Metadata } from "next";
import { faqItems } from "@/components/marketing/product-copy";
import { toolPage } from "@/components/marketing/tool-page";
import { INTERVIEW_EMAIL_PAGE } from "@/content/pages";
import { InterviewEmailTool } from "@/features/tools/components/interview-email/interview-email-tool";
import en from "@/data/texts/en/interview-email.json";
import { localizedMetadata, requirePublished } from "@/i18n/publish";
import { getLocale, getMessages } from "@/i18n/server";

const PATH = INTERVIEW_EMAIL_PAGE.path;

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getMessages("interviewEmail");
  return localizedMetadata({ title: meta.title, description: meta.description, path: PATH });
}

export default async function InterviewEmailPage() {
  await requirePublished(PATH);
  const [t, locale] = await Promise.all([getMessages("interviewEmail"), getLocale()]);
  return toolPage({
    id: "interview-email",
    tool: "interviewEmail",
    path: PATH,
    t,
    privacy: t.privacy,
    stage: <InterviewEmailTool t={t.tool} words={t.email} locale={locale} />,
    faq: faqItems(en.faq, t.faq),
  });
}
