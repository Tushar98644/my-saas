import type { RecruiterReport } from "@/features/resume/lib/checks/types";
import type { MatchCheckMessages } from "@/features/match-check/lib/copy";
import type { UploadState } from "@/features/tools/components/shared/upload-box";
import { checkResumeFile } from "./check-file";

export type ResumeFile =
  | Exclude<UploadState, { status: "read" }>
  | (Extract<UploadState, { status: "read" }> & { text: string; report: RecruiterReport });

export async function readResumeFile(file: File, t: MatchCheckMessages): Promise<ResumeFile> {
  const checked = await checkResumeFile(file);
  if (!checked.ok) return { status: "failed", message: checked.message ?? t.upload.failed };
  const text = checked.report.readText.trim();
  if (!text) return { status: "failed", message: t.upload.pictureOnly };
  return { status: "read", file, text, words: checked.report.wordCount, report: checked.report };
}
