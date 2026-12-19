import type { Locale } from "@/i18n/config";
import { loadMessages } from "@/i18n/messages";
import { localizer, pageKey } from "@/i18n/pages";
import { publishedPages } from "@/i18n/publish";
import { HUB_TOOLS, type HubToolId } from "@/lib/seo-pages/free-tools";
import { boardNav } from "./board-links";
import { artSrc, TOOL_ART, type ToolFrame, type ToolPageId } from "./tool-art";

// What every tool's page shares around its own words, as data for both frames (the App Router pages' and the lean
// ones'): its pen picture, the way back to Tools, and three more tools at the end.

// What someone on this page is likely to need next. Only tools whose words need no numbers filled in.
type NextId = Exclude<HubToolId, "resumeTemplates" | "resumeExamples">;
const NEXT: Record<ToolPageId, readonly [NextId, NextId, NextId]> = {
  resumeChecker: ["bulletChecker", "jobMatch", "aiResumeCheck"],
  bulletChecker: ["resumeChecker", "aiResumeCheck", "jobMatch"],
  aiResumeCheck: ["bulletChecker", "resumeChecker", "jobMatch"],
  resumeBuilder: ["resumeChecker", "bulletChecker", "jobMatch"],
  resumeTemplates: ["resumeChecker", "aiResumeCheck", "jobMatch"],
  resumeExamples: ["bulletChecker", "resumeChecker", "jobMatch"],
  jobMatch: ["resumeChecker", "scamCheck", "bulletChecker"],
  scamCheck: ["jobMatch", "salaryCalculator", "interviewEmail"],
  jobPostChecker: ["hiringSignals", "jobMatch", "scamCheck"],
  hiringSignals: ["jobPostChecker", "jobMatch", "resumeChecker"],
  salaryCalculator: ["jobMatch", "noticePeriod", "resignationLetter"],
  inHand: ["salaryCalculator", "noticePeriod", "resignationLetter"],
  applicationTracker: ["interviewEmail", "jobMatch", "scamCheck"],
  interviewEmail: ["jobMatch", "salaryCalculator", "resignationLetter"],
  resignationLetter: ["twoWeeksNotice", "noticePeriod", "resumeChecker"],
  twoWeeksNotice: ["resignationLetter", "noticePeriod", "resumeChecker"],
  noticePeriod: ["resignationLetter", "twoWeeksNotice", "resumeChecker"],
};

export async function toolFrame(locale: Locale, id: ToolPageId): Promise<ToolFrame> {
  const [{ moreTools }, { tools }, nav, published] = await Promise.all([
    loadMessages(locale, "site"),
    loadMessages(locale, "freeTools"),
    boardNav(locale),
    publishedPages(locale),
  ]);
  const href = localizer(locale, published);
  const back = nav.links.at(-1);
  if (!back) throw new Error(`${locale} has no Tools link`);
  return {
    art: artSrc(TOOL_ART[id]),
    back,
    ...moreTools,
    more: NEXT[id].flatMap((next) => {
      const path = HUB_TOOLS.find((tool) => tool.id === next)?.page.path;
      const key = path ? pageKey(path) : null;
      if (!path || key === null || !published.has(key)) return [];
      return [{ href: href(path), ...tools[next], art: artSrc(TOOL_ART[next]) }];
    }),
  };
}
