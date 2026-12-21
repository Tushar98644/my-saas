import type { Format } from "@/i18n/intl";
import type { RecruiterReport } from "@/features/resume/lib/checks/types";
import type { ResumeLint } from "@/features/resume/lib/lint/types";
import type { DashboardMessages } from "../i18n";
import { linesChip, reportChip } from "../resume-status";

export type NextFix = {
  tone: "fix" | "check" | "good" | "empty";
  label: string;
  // Where its button goes; none when there's nothing to do.
  cta?: { label: string; to: "line" | "file" | "page" };
};

// One thing to fix per resume, the most serious first: the file itself, then weak lines, then the file's warnings.
export function nextFix(
  {
    blank,
    report,
    lint,
  }: { blank: boolean; report: RecruiterReport | undefined; lint: ResumeLint },
  t: DashboardMessages,
  format: Format,
): NextFix {
  const { card } = t;
  if (blank) return { tone: "empty", label: card.empty, cta: { label: card.fillIn, to: "page" } };
  const file = reportChip(report, t, format);
  const lines = linesChip(lint, t, format);
  const seeFile = { label: card.seeFile, to: "file" } as const;
  if (file?.status === "fail") return { tone: "fix", label: file.label, cta: seeFile };
  if (lines?.status === "warn")
    return { tone: "check", label: lines.label, cta: { label: card.fixLine, to: "line" } };
  if (file?.status === "warn") return { tone: "check", label: file.label, cta: seeFile };
  return { tone: "good", label: card.allGood };
}
