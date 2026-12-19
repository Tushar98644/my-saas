import type { Metadata } from "next";
import { CHROME_STORE_URL } from "@/lib/extension/store";
import { JobMatchTool } from "@/components/match-check/job-match-tool";
import { JsonLd } from "@/components/site/json-ld";
import { ROUTES } from "@/components/site/routes";
import { toolFrame } from "@/components/site-v2/tool-frame";
import { BRAND } from "@/config/brand";
import { fmt } from "@/i18n/format";
import { getLocalize, localizedMetadata, requirePublished } from "@/i18n/publish";
import { getFormat, getLocale, getMessages } from "@/i18n/server";
import { appUrl } from "@/lib/env";
import { freeToolJsonLd } from "@/lib/seo/json-ld";
import { JOB_MATCH_PAGE } from "@/lib/seo-pages/pages";
import {
  ClosingCta,
  FaqSection,
  FrameGap,
  Frames,
  ToolHero,
  ToolStage,
} from "../_components/section";
import { jobMatchFaq } from "./faq";

const PATH = JOB_MATCH_PAGE.path;

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getMessages("jobMatch");
  return localizedMetadata({ title: meta.title, description: meta.description, path: PATH });
}

export default async function JobMatchPage() {
  await requirePublished(PATH);
  const t = await getMessages("jobMatch");
  const tool = await getMessages("matchCheck");
  const { fixes } = await getMessages("fileChecks");
  const locale = await getLocale();
  const format = await getFormat();
  const href = await getLocalize();
  const faq = jobMatchFaq(t.faq, format, href);
  const app = {
    name: fmt(t.toolName, { brand: BRAND.name }),
    path: href(PATH),
    description: t.intro,
  };
  const frame = await toolFrame(locale, "jobMatch");
  return (
    <>
      <JsonLd data={freeToolJsonLd(app, appUrl(), locale)} />
      <ToolHero frame={frame} eyebrow={t.eyebrow} title={t.title} titleEm={t.titleEm}>
        {t.intro}
      </ToolHero>
      <Frames>
        <ToolStage>
          <JobMatchTool t={tool} locale={locale} fileFixes={fixes} />
        </ToolStage>
        <FrameGap />
        <FaqSection id="job-match-faq-title" title={t.faqTitle} items={faq} />
        <FrameGap />
      </Frames>
      {/* The check above is this page's main action, so the extension link here is a second one. */}
      <ClosingCta
        frame={frame}
        titleId="job-match-end-title"
        title={t.closing.title}
        pose="read"
        art={t.closing.otto}
        href={CHROME_STORE_URL ?? ROUTES.dashboardJobs}
        action={t.closing.cta}
        note={t.closing.note}
        variant="ghost"
        desktopOnly={CHROME_STORE_URL !== null}
      />
    </>
  );
}
