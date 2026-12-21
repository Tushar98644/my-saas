import type { Metadata } from "next";
import { faqItems } from "@/components/marketing/product-copy";
import { FramedSection, SECTION_TITLE_CLASSES } from "@/components/marketing/section";
import { toolPage } from "@/components/marketing/tool-page";
import { Icon } from "@/components/site/icons";
import { k } from "@/components/site/kit";
import { ROUTES } from "@/components/site/routes";
import { TextLink } from "@/components/site/text-link";
import { SEO_PATHS } from "@/content/paths";
import {
  CHECK_IDS,
  CHECK_NAMES,
  RESUME_CHECKER_PAGE,
  resumeCheckerFaqValues,
} from "@/content/tools/resume-checker";
import { ResumeCheckerTool } from "@/features/tools/components/resume-checker/resume-checker-tool";
import { fmt } from "@/i18n/format";
import en from "@/i18n/messages/en/resume-checker";
import { getLocalize, localizedMetadata, requirePublished } from "@/i18n/publish";
import { getFormat, getMessages, MessagesFor } from "@/i18n/server";
import { cn } from "@/lib/utils";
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
  const format = await getFormat();
  const href = await getLocalize();
  const count = format.number(CHECK_IDS.length);
  const linkTo = (path: string) => ({
    link: (chunk: string) => <TextLink href={href(path)}>{chunk}</TextLink>,
  });
  return toolPage({
    id: "resume-checker",
    tool: "resumeChecker",
    path: PATH,
    t: { ...t, intro: fmt(t.intro, { count }) },
    stage: (
      <MessagesFor namespaces={RESUME_CHECKER_TOOL_NAMESPACES}>
        <ResumeCheckerTool t={t.tool} />
      </MessagesFor>
    ),
    section: (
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
    ),
    faq: faqItems(en.faq, t.faq, resumeCheckerFaqValues(format), {
      jobMatch: linkTo(SEO_PATHS.jobMatch),
      next: linkTo(ROUTES.pricing),
    }),
  });
}
