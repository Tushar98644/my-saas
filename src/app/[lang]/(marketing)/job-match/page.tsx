import type { Metadata } from "next";
import { toolPage } from "@/components/marketing/tool-page";
import { JOB_MATCH_PAGE } from "@/content/pages";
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
  const { fixes } = await getMessages("fileChecks");
  return toolPage({
    id: "job-match",
    tool: "jobMatch",
    path: PATH,
    t,
    stage: (
      <JobMatchTool
        t={await getMessages("matchCheck")}
        locale={await getLocale()}
        fileFixes={fixes}
      />
    ),
    faq: jobMatchFaq(t.faq, await getFormat(), await getLocalize()),
    extension: true,
  });
}
