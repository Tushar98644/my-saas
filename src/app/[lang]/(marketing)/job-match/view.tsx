import type { Metadata } from "next";
import { toolPage } from "@/components/marketing/tool-page";
import { JOB_MATCH_PAGE } from "@/content/pages";
import { exampleOf } from "@/features/match-check/components/match-example";
import { sampleTexts } from "@/features/match-check/components/sample";
import { matchFromText } from "@/features/match-check/lib/from-text";
import { JobMatchTool } from "@/features/match-check/components/job-match-tool";
import { getLocalize, localizedMetadata, requirePublished } from "@/i18n/publish";
import { getFormat, getLocale, getMessages } from "@/i18n/server";
import { jobMatchFaq } from "./faq";

const PATH = JOB_MATCH_PAGE.path;

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getMessages("jobMatch");
  return localizedMetadata({ title: meta.title, description: meta.description, path: PATH });
}

export default async function JobMatchPage() {
  await requirePublished(PATH);
  const t = await getMessages("jobMatch");
  const words = await getMessages("matchCheck");
  const { fixes } = await getMessages("fileChecks");
  const { dropOne, fileCheck } = await getMessages("ui");
  const sample = sampleTexts();
  return toolPage({
    id: "job-match",
    tool: "jobMatch",
    path: PATH,
    t,
    privacy: t.privacy,
    stage: (
      <JobMatchTool
        t={words}
        locale={await getLocale()}
        fileFixes={fixes}
        fileWords={{ dropOne, fileCheck }}
        example={exampleOf(
          matchFromText(sample.resume, sample.job, { top: words.result.places.top }),
        )}
      />
    ),
    faq: jobMatchFaq(t.faq, await getFormat(), await getLocalize()),
    extension: true,
  });
}
