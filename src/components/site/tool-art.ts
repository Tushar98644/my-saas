import { picture } from "@/lib/assets/pictures";
import type { HubToolId } from "@/content/free-tools";

// A tool page's pictures and the shape of its frame, apart from tool-frame.ts: that reads the published pages, which
// only the server may do, and client components draw these too (section.tsx, through the account page's sign-in).

// Tools whose pages aren't on /free-tools' own list.
type OtherToolId = "inHand" | "resumeBuilder" | "applicationTracker";
export type ToolPageId = HubToolId | OtherToolId;

// Each tool's drawing in public/board/tools (scripts/assets/drawings/tool-icons.mjs).
export const TOOL_ART: Record<ToolPageId, string> = {
  resumeChecker: "resume-checker",
  bulletChecker: "line-checker",
  aiResumeCheck: "ai-check",
  jobMatch: "job-match",
  resumeTemplates: "resume-templates",
  resumeExamples: "resume-examples",
  salaryCalculator: "salary-calculator",
  resignationLetter: "resignation-letter",
  twoWeeksNotice: "two-weeks-notice",
  noticePeriod: "notice-period",
  interviewEmail: "interview-emails",
  scamCheck: "scam-check",
  jobPostChecker: "job-post-checker",
  hiringSignals: "who-is-hiring",
  inHand: "in-hand-salary",
  resumeBuilder: "resume-builder",
  applicationTracker: "application-tracker",
};
export const artSrc = (art: string) => picture(`/board/tools/${art}.webp`);
// Every drawing's own size.
export const ART_WIDTH = 320;
export const ART_HEIGHT = 368;

export type ToolFrame = {
  art: string;
  back: { href: string; label: string };
  title: string;
  all: string;
  more: { href: string; name: string; text: string; art: string }[];
};
