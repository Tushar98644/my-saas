import type { Metadata } from "next";
import { JobPostCheckerTool } from "@/components/job-post-checker/job-post-checker-tool";
import { JsonLd } from "@/components/site/json-ld";
import { BRAND } from "@/config/brand";
import { fmt } from "@/i18n/format";
import { getLocalize, localizedMetadata, requirePublished } from "@/i18n/publish";
import { getFormat, getLocale, getMessages } from "@/i18n/server";
import { FRESH_FOR_MS } from "@/lib/job-feed/records";
import { appUrl } from "@/lib/env";
import { freeToolJsonLd } from "@/lib/seo/json-ld";
import { DAY_MS } from "@/lib/time";
import { FaqSection, FrameGap, Frames, ToolHero, ToolStage } from "../_components/section";
import { jobPostCheckerFaq } from "./faq";

const PATH = "/job-post-checker";

const FRESH_DAYS = Math.round(FRESH_FOR_MS / DAY_MS);

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getMessages("jobPostChecker");
  return localizedMetadata({
    title: meta.title,
    description: meta.description,
    path: PATH,
  });
}

export default async function JobPostCheckerPage() {
  await requirePublished(PATH);
  const t = await getMessages("jobPostChecker");
  const locale = await getLocale();
  const format = await getFormat();
  const href = await getLocalize();
  const faq = jobPostCheckerFaq(t.faq, format, FRESH_DAYS);
  const app = {
    name: fmt(t.toolName, { brand: BRAND.name }),
    path: href(PATH),
    description: t.intro,
  };
  return (
    <>
      <JsonLd data={freeToolJsonLd(app, appUrl(), locale)} />
      <ToolHero eyebrow={t.eyebrow} title={t.title} titleEm={t.titleEm}>
        {t.intro}
      </ToolHero>
      <Frames className="pb-24 sm:pb-32">
        <ToolStage>
          <JobPostCheckerTool
            words={{ tool: t.tool, families: t.families, levels: t.levels }}
            locale={locale}
            days={FRESH_DAYS}
          />
        </ToolStage>
        <FrameGap />
        <FaqSection id="job-post-checker-faq-title" title={t.faqTitle} items={faq} />
        <FrameGap />
      </Frames>
    </>
  );
}
