import { picture } from "@/lib/assets/pictures";
import type { HubToolId } from "@/content/free-tools";

// A tool page's pictures and the shape of its frame, apart from tool-frame.ts: that reads the published pages, which
// only the server may do, and client components draw these too (section.tsx, through the account page's sign-in).

// Tools whose pages aren't on /free-tools' own list.
type OtherToolId = "inHand" | "resumeBuilder" | "applicationTracker";
export type ToolPageId = HubToolId | OtherToolId;

// Each tool's drawing in public/board/tools.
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
export const artSrc = (art: string) => picture(`/board/tools/${art}.avif`);
// The empty strip at each drawing's right, of its 320px: moved out over the page's edge (artEdge), so the
// ink ends on it.
const EMPTY_RIGHT: Record<string, number> = {
  "resume-checker": 71,
  "line-checker": 75,
  "ai-check": 33,
  "job-match": 68,
  "resume-templates": 63,
  "resume-examples": 41,
  "salary-calculator": 66,
  "resignation-letter": 14,
  "two-weeks-notice": 63,
  "notice-period": 55,
  "interview-emails": 50,
  "scam-check": 59,
  "job-post-checker": 50,
  "who-is-hiring": 20,
  "in-hand-salary": 4,
  "resume-builder": 28,
  "application-tracker": 42,
  extension: 44,
};
export const artEdge = (src: string): string => {
  const name = src.slice(src.lastIndexOf("/") + 1, src.lastIndexOf("."));
  return `${((EMPTY_RIGHT[name] ?? 0) / 3.2).toFixed(1)}%`;
};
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
