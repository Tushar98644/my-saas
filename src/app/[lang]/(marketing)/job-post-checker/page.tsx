import type { Metadata } from "next";
import { JobPostCheckerTool } from "@/components/job-post-checker/job-post-checker-tool";
import { JsonLd } from "@/components/site/json-ld";
import { toolFrame } from "@/components/site-v2/tool-frame";
import { BRAND } from "@/config/brand";
import { fmt } from "@/i18n/format";
import { getLocalize, localizedMetadata, requirePublished } from "@/i18n/publish";
import { getFormat, getLocale, getMessages } from "@/i18n/server";
import { FRESH_FOR_MS } from "@/lib/job-feed/records";
import { appUrl } from "@/lib/env";
import { freeToolJsonLd } from "@/lib/seo/json-ld";
import { DAY_MS } from "@/lib/time";
import {
  FaqSection,
  FrameGap,
  Frames,
  MoreTools,
  ToolHero,
  ToolStage,
} from "../_components/section";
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
  const frame = await toolFrame(locale, "jobPostChecker");
  return (
    <>
      <JsonLd data={freeToolJsonLd(app, appUrl(), locale)} />
      <ToolHero frame={frame} eyebrow={t.eyebrow} title={t.title} titleEm={t.titleEm}>
        {t.intro}
      </ToolHero>
      <Frames>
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
      <MoreTools frame={frame} className="container-page pt-(--py) pb-24" />
    </>
  );
}
