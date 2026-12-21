import type { Format } from "@/i18n/intl";
import { followUpState } from "@/features/applications/lib/follow-up";
import type { Application } from "@/features/applications/lib/schema";
import { lintResume } from "@/features/resume/lib/lint/bullets";
import { firstWeakLine } from "@/features/resume/lib/lint/weak-lines";
import { resumeTitle } from "@/features/resume/lib/ops";
import type { Resume } from "@/features/resume/lib/schema";
import type { SetupItem, WeakLineTarget } from "@/features/onboarding/lib/checklist";
import type { DashboardMessages } from "../i18n";

export const UP_NEXT_ROWS = 4;
export const INTERVIEW_DAYS = 7;
const INTERVIEW_ROWS = 2;

export type SetupStepId = "looking_for" | "extension" | "matches";

export type FixTarget = WeakLineTarget & { title: string; lines: number; remember: boolean };
export type TailorTarget = { resumeId: string; company: string; ran: boolean };

export type NextStep =
  | { kind: "upload" }
  | { kind: "interview"; application: Application }
  | { kind: "follow_up"; due: Application[] }
  | ({ kind: "fix" } & FixTarget)
  | ({ kind: "tailor" } & TailorTarget)
  | { kind: "setup"; id: SetupStepId };

export type NextStepFacts = {
  now: number;
  ownResumes: number;
  applications: readonly Application[];
  fix: FixTarget | null;
  tailor: TailorTarget | null;
  setup: { items: readonly SetupItem[] } | null;
};

function startOfDay(time: number): number {
  const day = new Date(time);
  day.setHours(0, 0, 0, 0);
  return day.getTime();
}

function dayAfter(day: number, days: number): number {
  const next = new Date(day);
  next.setDate(next.getDate() + days);
  return next.getTime();
}

// Interview days are stored as local noon, so the window runs on local calendar days.
export function interviewsSoon(applications: readonly Application[], now: number): Application[] {
  const today = startOfDay(now);
  const end = dayAfter(today, INTERVIEW_DAYS + 1);
  return applications
    .filter(
      (application) =>
        application.status === "interview" &&
        application.interviewAt !== null &&
        application.interviewAt >= today &&
        application.interviewAt < end,
    )
    .sort((a, b) => (a.interviewAt ?? 0) - (b.interviewAt ?? 0));
}

export function followUpsDue(applications: readonly Application[], now: number): Application[] {
  return applications
    .filter((application) => followUpState(application, now) === "due")
    .sort((a, b) => (a.followUpAt ?? 0) - (b.followUpAt ?? 0));
}

// Dated things first, then what makes the matches better (the search, the resume), then the rest of the setup.
export function nextSteps(facts: NextStepFacts): NextStep[] {
  const steps: NextStep[] = [];
  if (facts.ownResumes === 0) steps.push({ kind: "upload" });
  for (const application of interviewsSoon(facts.applications, facts.now).slice(
    0,
    INTERVIEW_ROWS,
  )) {
    steps.push({ kind: "interview", application });
  }
  const due = followUpsDue(facts.applications, facts.now);
  if (due.length > 0) steps.push({ kind: "follow_up", due });
  // With no resume yet, the upload above is the first step.
  const left = (facts.setup?.items ?? []).flatMap((item) =>
    item.done || item.id === "resume" ? [] : [item.id],
  );
  if (left.includes("looking_for")) steps.push({ kind: "setup", id: "looking_for" });
  if (facts.fix) steps.push({ kind: "fix", ...facts.fix });
  for (const id of left) if (id !== "looking_for") steps.push({ kind: "setup", id });
  if (facts.tailor) steps.push({ kind: "tailor", ...facts.tailor });
  return steps.slice(0, UP_NEXT_ROWS);
}

// The setup's own weak line comes first, so fixing it ticks the setup row off.
export function fixTarget(
  own: readonly Resume[],
  setupLine: WeakLineTarget | null,
): FixTarget | null {
  const remembered = setupLine ? own.find((resume) => resume.id === setupLine.resumeId) : undefined;
  if (setupLine && remembered) {
    return {
      ...setupLine,
      title: resumeTitle(remembered),
      lines: Math.max(1, lintResume(remembered).totals.withIssues),
      remember: true,
    };
  }
  const ordered = [
    ...own.filter((resume) => resume.tailor === null),
    ...own.filter((resume) => resume.tailor !== null),
  ];
  for (const resume of ordered) {
    const { byBullet, totals } = lintResume(resume);
    if (totals.withIssues === 0) continue;
    const bulletId = firstWeakLine(resume, (id) =>
      Object.hasOwn(byBullet, id) ? byBullet[id] : undefined,
    );
    if (!bulletId) continue;
    return {
      resumeId: resume.id,
      bulletId,
      title: resumeTitle(resume),
      lines: totals.withIssues,
      remember: false,
    };
  }
  return null;
}

const WEEKDAY = { weekday: "short", month: "short", day: "numeric" } as const;

export function interviewDay(
  at: number,
  now: number,
  { steps }: DashboardMessages,
  format: Format,
): string {
  const today = startOfDay(now);
  const day = startOfDay(at);
  if (day === today) return steps.today;
  if (day === dayAfter(today, 1)) return steps.tomorrow;
  return format.date(at, WEEKDAY);
}
