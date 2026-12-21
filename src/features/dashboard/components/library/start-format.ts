"use client";

import { roomForResume } from "@/features/account/components/upgrade/pro-tools";
import { TEMPLATE_INFO, orderByHint, withTemplate } from "@/features/resume/lib/pdf/templates";
import { emptyResume, type TemplateId } from "@/features/resume/lib/schema";
import { useStudioStore } from "@/features/resume/lib/store/resume-store";

// A fresh resume in the chosen look, opened on Fix. False when there's no room: the prompt that asks for it runs retry.
export async function startInFormat(id: TemplateId, retry: () => void): Promise<boolean> {
  if (!(await roomForResume(retry))) return false;
  const blank = withTemplate(emptyResume(), id);
  const hint = TEMPLATE_INFO[id].sectionOrderHint;
  const { addResume, setStep } = useStudioStore.getState();
  addResume(hint ? { ...blank, sectionOrder: orderByHint(blank.sectionOrder, hint) } : blank);
  setStep("fix");
  return true;
}
