import type { Metadata } from "next";
import { InterviewEmailTool } from "@/components/interview-email/interview-email-tool";
import { JsonLd } from "@/components/site/json-ld";
import { ROUTES } from "@/components/site/routes";
import { toolFrame } from "@/components/site-v2/tool-frame";
import { BRAND } from "@/config/brand";
import { fmt } from "@/i18n/format";
import { getLocalize, localizedMetadata, requirePublished } from "@/i18n/publish";
import { getLocale, getMessages } from "@/i18n/server";
import { appUrl } from "@/lib/env";
import { freeToolJsonLd } from "@/lib/seo/json-ld";
import { INTERVIEW_EMAIL_PAGE } from "@/lib/seo-pages/pages";
import {
  ClosingCta,
  FaqSection,
  FrameGap,
  Frames,
  ToolHero,
  ToolStage,
} from "../_components/section";
import { interviewEmailFaq } from "./faq";

const PATH = INTERVIEW_EMAIL_PAGE.path;

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getMessages("interviewEmail");
  return localizedMetadata({ title: meta.title, description: meta.description, path: PATH });
}

export default async function InterviewEmailPage() {
  await requirePublished(PATH);
  const t = await getMessages("interviewEmail");
  const locale = await getLocale();
  const href = await getLocalize();
  const faq = interviewEmailFaq(t.faq);
  const app = {
    name: fmt(t.toolName, { brand: BRAND.name }),
    path: href(PATH),
    description: t.intro,
  };
  const frame = await toolFrame(locale, "interviewEmail");
  return (
    <>
      <JsonLd data={freeToolJsonLd(app, appUrl(), locale)} />
      <ToolHero frame={frame} eyebrow={t.eyebrow} title={t.title} titleEm={t.titleEm}>
        {t.intro}
      </ToolHero>
      <Frames>
        <ToolStage>
          <InterviewEmailTool t={t.tool} words={t.email} locale={locale} />
        </ToolStage>
        <FrameGap />
        <FaqSection id="interview-email-faq-title" title={t.faqTitle} items={faq} />
        <FrameGap />
      </Frames>
      <ClosingCta
        frame={frame}
        titleId="interview-email-end-title"
        title={t.closing.title}
        pose="read"
        art={t.closing.otto}
        href={ROUTES.dashboardJobs}
        action={t.closing.cta}
        note={t.closing.note}
        variant="ghost"
      />
    </>
  );
}
