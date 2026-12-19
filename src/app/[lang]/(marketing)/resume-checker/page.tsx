import type { Metadata } from "next";
import { ResumeCheckerTool } from "@/components/resume-checker/resume-checker-tool";
import { JsonLd } from "@/components/site/json-ld";
import { Icon } from "@/components/site-v2/icons";
import k from "@/components/site-v2/kit.module.css";
import { BRAND } from "@/config/brand";
import { fmt } from "@/i18n/format";
import { getLocalize, localizedMetadata, requirePublished } from "@/i18n/publish";
import { getFormat, getLocale, getMessages, MessagesFor } from "@/i18n/server";
import { appUrl } from "@/lib/env";
import { freeToolJsonLd } from "@/lib/seo/json-ld";
import { ROUTES } from "@/components/site/routes";
import { toolFrame } from "@/components/site-v2/tool-frame";
import { CHECK_IDS, CHECK_NAMES, RESUME_CHECKER_PAGE } from "@/lib/seo-pages/tools/resume-checker";
import { cn } from "@/lib/utils";
import {
  ClosingCta,
  FaqSection,
  FrameGap,
  FramedSection,
  Frames,
  SECTION_TITLE_CLASSES,
  ToolHero,
  ToolStage,
} from "../_components/section";
import { resumeCheckerFaq } from "./faq";
import { RESUME_CHECKER_TOOL_NAMESPACES } from "./namespaces";

const PATH = RESUME_CHECKER_PAGE.path;

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getMessages("resumeChecker");
  return localizedMetadata({ title: meta.title, description: meta.description, path: PATH });
}

export default async function ResumeCheckerPage() {
  await requirePublished(PATH);
  const t = await getMessages("resumeChecker");
  const checks = await getMessages("fileChecks");
  const locale = await getLocale();
  const format = await getFormat();
  const href = await getLocalize();
  const faq = resumeCheckerFaq(t.faq, format, href);
  const count = format.number(CHECK_IDS.length);
  const intro = fmt(t.intro, { count });
  const app = {
    name: fmt(t.toolName, { brand: BRAND.name }),
    path: href(PATH),
    description: intro,
  };
  const frame = await toolFrame(locale, "resumeChecker");
  return (
    <>
      <JsonLd data={freeToolJsonLd(app, appUrl(), locale)} />
      <ToolHero frame={frame} eyebrow={t.eyebrow} title={t.title} titleEm={t.titleEm}>
        {intro}
      </ToolHero>
      <Frames>
        <ToolStage>
          <MessagesFor namespaces={RESUME_CHECKER_TOOL_NAMESPACES}>
            <ResumeCheckerTool t={t.tool} />
          </MessagesFor>
        </ToolStage>
        <FrameGap />
        <FramedSection
          labelledBy="resume-checker-checks-title"
          className="grid gap-10 lg:grid-cols-3 lg:gap-12"
        >
          <div className="flex flex-col gap-5">
            <h2 id="resume-checker-checks-title" className={SECTION_TITLE_CLASSES}>
              {t.checks.title}
            </h2>
            <p className={k.body}>{fmt(t.checks.intro, { count })}</p>
          </div>
          <ul role="list" className={cn(k.rows, "grid sm:grid-cols-2 sm:gap-x-8 lg:col-span-2")}>
            {CHECK_IDS.map((id) => (
              <li key={id} className="flex min-h-14 items-center gap-3 py-4">
                <Icon name="check" className="text-pass" />
                <span className="text-[15px]/6 font-medium text-ink">
                  {checks.results[CHECK_NAMES[id]].title}
                </span>
              </li>
            ))}
          </ul>
        </FramedSection>
        <FrameGap />
        <FaqSection id="resume-checker-faq-title" title={t.faqTitle} items={faq} />
        <FrameGap />
      </Frames>
      {/* The check above is this page's main action, so the jobs link here is a second one. */}
      <ClosingCta
        frame={frame}
        titleId="resume-checker-end-title"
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
