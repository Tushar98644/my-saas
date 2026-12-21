"use client";

import { entryFieldId, SUMMARY_INPUT_ID } from "@/features/studio/components/editor/focus";
import type { Messages } from "@/i18n/messages";
import { jumpToLine, showInEditor } from "@/features/tailor/components/jump";
import type { ReviewTarget } from "@/features/resume/lib/lint/review";
import { useStudioStore } from "@/features/resume/lib/store/resume-store";

export function openTarget(resumeId: string, target: ReviewTarget | null): void {
  if (target?.kind === "line") {
    jumpToLine(resumeId, target.bulletId);
    return;
  }
  const store = useStudioStore.getState();
  if (store.activeId !== resumeId) store.setActive(resumeId);
  showInEditor(
    target?.kind === "summary"
      ? SUMMARY_INPUT_ID
      : target?.kind === "entry"
        ? entryFieldId(target.entryId, "heading")
        : null,
  );
}

export function targetLabel(t: Messages["studio"]["targets"], target: ReviewTarget | null): string {
  if (target?.kind === "line") return t.line;
  if (target?.kind === "summary") return t.summary;
  if (target?.kind === "entry") return t.entry;
  return t.editor;
}
