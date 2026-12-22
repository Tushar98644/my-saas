import type { Metadata } from "next";
import { faqItems } from "@/components/marketing/product-copy";
import { toolPage } from "@/components/marketing/tool-page";
import { POST_CHECK_LIMITS } from "@/features/jobs/lib/facts/post-check-types";
import { JobPostCheckerTool } from "@/features/tools/components/job-post-checker/job-post-checker-tool";
import en from "@/data/texts/en/job-post-checker.json";
import { localizedMetadata, requirePublished } from "@/i18n/publish";
import { getFormat, getLocale, getMessages } from "@/i18n/server";

const PATH = "/job-post-checker";

export async function generateMetadata(): Promise<Metadata> {
  const { meta } = await getMessages("jobPostChecker");
  return localizedMetadata({ title: meta.title, description: meta.description, path: PATH });
}

export default async function JobPostCheckerPage() {
  await requirePublished(PATH);
  const t = await getMessages("jobPostChecker");
  const format = await getFormat();
  return toolPage({
    id: "job-post-checker",
    tool: "jobPostChecker",
    path: PATH,
    t,
    privacy: t.tool.privacy,
    stage: (
      <JobPostCheckerTool
        words={{ tool: t.tool, families: t.families, levels: t.levels }}
        locale={await getLocale()}
        days={POST_CHECK_LIMITS.days}
      />
    ),
    faq: faqItems(en.faq, t.faq, {
      days: format.number(POST_CHECK_LIMITS.days),
      min: format.number(POST_CHECK_LIMITS.minSimilar),
      top: format.number(POST_CHECK_LIMITS.commonSkills),
    }),
  });
}
