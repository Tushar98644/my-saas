import type { Metadata } from "next";
import type { ReactNode } from "react";
import { faqItems } from "@/components/marketing/product-copy";
import { toolPage } from "@/components/marketing/tool-page";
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
import en from "@/data/texts/en/resume-checker.json";
import { DEFAULT_LOCALE } from "@/i18n/config";
import { getLocalize, localizedMetadata, requirePublished } from "@/i18n/publish";
import { MessagesProvider } from "@/i18n/provider";
import { getFormat, getLocale, getMessages } from "@/i18n/server";
import type { Messages } from "@/i18n/messages";

const PATH = RESUME_CHECKER_PAGE.path;

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getMessages("resumeChecker");
  return localizedMetadata({ title: meta.title, description: meta.description, path: PATH });
}

// What the checker reads in the browser: of the studio's and the file box's words only its own, and the checks' words
// only where a report, which comes in English, has to be translated. All of them would be a third of this page.
async function ReportWords({ children }: { children: ReactNode }) {
  const locale = await getLocale();
  const { checks, counts, readText, review } = await getMessages("studio");
  const { problems, warnings, filePassed } = review;
  const { dropOne, fileCheck } = await getMessages("ui");
  const messages = {
    studio: {
      checks,
      counts,
      readText,
      review: { problems, warnings, filePassed },
    } as Messages["studio"],
    ui: { dropOne, fileCheck } as Messages["ui"],
    ...(locale === DEFAULT_LOCALE ? null : { fileChecks: await getMessages("fileChecks") }),
  };
  return (
    <MessagesProvider locale={locale} messages={messages}>
      {children}
    </MessagesProvider>
  );
}

export default async function ResumeCheckerPage() {
  await requirePublished(PATH);
  const t = await getMessages("resumeChecker");
  const { results, fixes } = await getMessages("fileChecks");
  const href = await getLocalize();
  const linkTo = (path: string) => ({
    link: (chunk: string) => <TextLink href={href(path)}>{chunk}</TextLink>,
  });
  return toolPage({
    id: "resume-checker",
    tool: "resumeChecker",
    path: PATH,
    t,
    privacy: t.privacy,
    stage: (
      <ReportWords>
        <ResumeCheckerTool
          t={t.tool}
          example={{
            found: { id: "columns", ...results.columnsPdf, fix: fixes.oneColumn },
            passed: CHECK_IDS.filter((id) => id !== "columns").map(
              (id) => results[CHECK_NAMES[id]].title,
            ),
          }}
        />
      </ReportWords>
    ),
    faq: faqItems(en.faq, t.faq, resumeCheckerFaqValues(await getFormat()), {
      jobMatch: linkTo(SEO_PATHS.jobMatch),
      next: linkTo(ROUTES.pricing),
    }),
  });
}
