import { picture } from "@/lib/assets/pictures";
import type { HubToolId } from "@/content/free-tools";

type OtherToolId = "inHand" | "resumeBuilder" | "applicationTracker";
export type ToolPageId = HubToolId | OtherToolId;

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

export type Paint = "blue" | "iris" | "sky" | "pink" | "coral";
export const TOOL_PAINT: Record<ToolPageId, Paint> = {
  resumeChecker: "blue",
  bulletChecker: "blue",
  aiResumeCheck: "blue",
  resumeBuilder: "blue",
  resumeTemplates: "blue",
  resumeExamples: "blue",
  jobMatch: "iris",
  jobPostChecker: "iris",
  hiringSignals: "iris",
  salaryCalculator: "sky",
  inHand: "sky",
  applicationTracker: "pink",
  interviewEmail: "pink",
  scamCheck: "coral",
  resignationLetter: "coral",
  twoWeeksNotice: "coral",
  noticePeriod: "coral",
};
export const PAINT_CLASS: Record<Paint, string> = {
  blue: "[--deep:var(--color-pen-700)] [--paint:var(--color-pen-600)] [--soft:var(--color-wash)]",
  iris: "[--deep:var(--color-paint-iris-ink)] [--paint:var(--color-paint-iris)] [--soft:var(--color-paint-iris-soft)]",
  sky: "[--deep:var(--color-paint-sky-ink)] [--paint:var(--color-paint-sky)] [--soft:var(--color-paint-sky-soft)]",
  pink: "[--deep:var(--color-paint-pink-ink)] [--paint:var(--color-paint-pink)] [--soft:var(--color-paint-pink-soft)]",
  coral:
    "[--deep:var(--color-paint-coral-ink)] [--paint:var(--color-paint-coral)] [--soft:var(--color-paint-coral-soft)]",
};
export const artSrc = (art: string) => picture(`/board/tools/${art}.avif`);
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
export const ART_WIDTH = 320;
export const ART_HEIGHT = 368;

export type ToolFrame = {
  art: string;
  paint: Paint;
  back: { href: string; label: string };
  title: string;
  all: string;
  more: { href: string; name: string; text: string; art: string }[];
};
