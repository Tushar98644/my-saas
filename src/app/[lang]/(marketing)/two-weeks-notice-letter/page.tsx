import type { Metadata } from "next";
import { ResignationLetterTool } from "@/components/resignation-letter/resignation-letter-tool";
import { JsonLd } from "@/components/site/json-ld";
import { ROUTES } from "@/components/site/routes";
import { toolFrame } from "@/components/site-v2/tool-frame";
import { BRAND } from "@/config/brand";
import { fmt } from "@/i18n/format";
import { getLocalize, localizedMetadata, requirePublished } from "@/i18n/publish";
import { getLocale, getMessages } from "@/i18n/server";
import { appUrl } from "@/lib/env";
import { freeToolJsonLd } from "@/lib/seo/json-ld";
import { TWO_WEEKS_NOTICE_PAGE } from "@/lib/seo-pages/pages";
import {
  ClosingCta,
  FaqSection,
  FrameGap,
  Frames,
  ToolHero,
  ToolStage,
} from "../_components/section";
import { resignationLetterFaq } from "../resignation-letter-generator/faq";

const PATH = TWO_WEEKS_NOTICE_PAGE.path;

export async function generateMetadata(): Promise<Metadata> {
  const { twoWeeks } = await getMessages("resignationLetter");
  return localizedMetadata({
    title: twoWeeks.meta.title,
    description: twoWeeks.meta.description,
    path: PATH,
  });
}

export default async function TwoWeeksNoticePage() {
  await requirePublished(PATH);
  const t = await getMessages("resignationLetter");
  const locale = await getLocale();
  const href = await getLocalize();
  const faq = [
    ...(["what", "immediate"] as const).map((key) => ({
      question: t.twoWeeks.faq[key].question,
      answer: t.twoWeeks.faq[key].answer,
    })),
    ...resignationLetterFaq(t.faq),
  ];
  const app = {
    name: fmt(t.toolName, { brand: BRAND.name }),
    path: href(PATH),
    description: t.twoWeeks.intro,
  };
  const frame = await toolFrame(locale, "twoWeeksNotice");
  return (
    <>
      <JsonLd data={freeToolJsonLd(app, appUrl(), locale)} />
      <ToolHero
        frame={frame}
        eyebrow={t.eyebrow}
        title={t.twoWeeks.title}
        titleEm={t.twoWeeks.titleEm}
      >
        {t.twoWeeks.intro}
      </ToolHero>
      <Frames>
        <ToolStage>
          <ResignationLetterTool t={t.tool} words={t.letter} locale={locale} startInDays={14} />
        </ToolStage>
        <FrameGap />
        <FaqSection id="two-weeks-faq-title" title={t.faqTitle} items={faq} />
        <FrameGap />
      </Frames>
      <ClosingCta
        frame={frame}
        titleId="two-weeks-end-title"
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
