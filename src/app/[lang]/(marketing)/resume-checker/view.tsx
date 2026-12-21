import type { Metadata } from "next";
import type { ReactNode } from "react";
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
import en from "@/data/texts/en/resume-checker.json";
import { getLocalize, localizedMetadata, requirePublished } from "@/i18n/publish";
import { MessagesProvider } from "@/i18n/provider";
import { getFormat, getLocale, getMessages } from "@/i18n/server";
import type { Messages } from "@/i18n/messages";
import { cn } from "@/lib/utils";

const PATH = RESUME_CHECKER_PAGE.path;

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getMessages("resumeChecker");
  return localizedMetadata({ title: meta.title, description: meta.description, path: PATH });
}

// What the checker's report reads in the browser. Of the studio's words only the report's own (recruiter-report,
// checks-list, read-text-panel): all of them would be a third of this page.
async function ReportWords({ children }: { children: ReactNode }) {
  const { checks, counts, readText, review, steps } = await getMessages("studio");
  const messages = {
    studio: { checks, counts, readText, review, steps } as Messages["studio"],
    fileChecks: await getMessages("fileChecks"),
    ui: await getMessages("ui"),
  };
  return (
    <MessagesProvider locale={await getLocale()} messages={messages}>
      {children}
    </MessagesProvider>
  );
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
      <ReportWords>
        <ResumeCheckerTool t={t.tool} />
      </ReportWords>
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
