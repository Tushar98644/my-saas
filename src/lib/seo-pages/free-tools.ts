import type { Messages } from "@/i18n/messages";
import {
  AI_RESUME_CHECK_PAGE,
  BULLET_CHECKER_PAGE,
  HIRING_SIGNALS_PAGE,
  INTERVIEW_EMAIL_PAGE,
  JOB_MATCH_PAGE,
  JOB_POST_CHECKER_PAGE,
  NOTICE_PERIOD_PAGE,
  RESUME_CHECKER_PAGE,
  RESUME_EXAMPLES_PAGE,
  RESIGNATION_LETTER_PAGE,
  RESUME_TEMPLATES_PAGE,
  SALARY_CALCULATOR_PAGE,
  SCAM_CHECK_PAGE,
  TWO_WEEKS_NOTICE_PAGE,
  type SeoPage,
  isServed,
} from "./pages";
import { SEO_PATHS } from "./paths";

export type HubToolId = keyof Messages["freeTools"]["tools"];

export type HubTool = {
  id: HubToolId;
  page: SeoPage;
  audience: "seekers" | "hiring";
  // Comes with Pro: the hub labels it, and the no-account lists leave it out.
  pro: boolean;
};

// The tools /free-tools lists, in its order.
export const HUB_TOOLS: readonly HubTool[] = [
  { id: "resumeChecker", page: RESUME_CHECKER_PAGE, audience: "seekers", pro: false },
  { id: "bulletChecker", page: BULLET_CHECKER_PAGE, audience: "seekers", pro: false },
  { id: "aiResumeCheck", page: AI_RESUME_CHECK_PAGE, audience: "seekers", pro: false },
  { id: "jobMatch", page: JOB_MATCH_PAGE, audience: "seekers", pro: false },
  { id: "resumeTemplates", page: RESUME_TEMPLATES_PAGE, audience: "seekers", pro: false },
  { id: "resumeExamples", page: RESUME_EXAMPLES_PAGE, audience: "seekers", pro: false },
  { id: "salaryCalculator", page: SALARY_CALCULATOR_PAGE, audience: "seekers", pro: false },
  { id: "resignationLetter", page: RESIGNATION_LETTER_PAGE, audience: "seekers", pro: false },
  { id: "twoWeeksNotice", page: TWO_WEEKS_NOTICE_PAGE, audience: "seekers", pro: false },
  { id: "noticePeriod", page: NOTICE_PERIOD_PAGE, audience: "seekers", pro: false },
  { id: "interviewEmail", page: INTERVIEW_EMAIL_PAGE, audience: "seekers", pro: false },
  { id: "scamCheck", page: SCAM_CHECK_PAGE, audience: "seekers", pro: false },
  { id: "jobPostChecker", page: JOB_POST_CHECKER_PAGE, audience: "hiring", pro: false },
  { id: "hiringSignals", page: HIRING_SIGNALS_PAGE, audience: "hiring", pro: false },
];

export function servedHubTools(served: (page: SeoPage) => boolean = isServed): HubTool[] {
  return HUB_TOOLS.filter((tool) => served(tool.page));
}

// The tools that need no account and no plan.
export function noAccountTools(served?: (page: SeoPage) => boolean): HubTool[] {
  return servedHubTools(served).filter((tool) => !tool.pro);
}

// The hub's sections that llms.txt and other pages link to.
export const HUB_ANCHORS = { chrome: "chrome", mcp: "mcp" } as const;

export function hubAnchor(anchor: keyof typeof HUB_ANCHORS): string {
  return `${SEO_PATHS.freeTools}#${HUB_ANCHORS[anchor]}`;
}

// How docs/mcp.md adds Otto Jobs to Claude Code.
export function claudeCodeCommand(serverUrl: string): string {
  return `claude mcp add --transport http otto-jobs ${serverUrl}`;
}
