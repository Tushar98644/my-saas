import { roomForResume } from "@/features/account/components/upgrade/pro-tools";
import { CHAR_LIMITS } from "@/features/studio/components/editor/limits";
import { handOffUpload } from "@/features/studio/components/upload/upload-handoff";
import { track } from "@/lib/analytics/client";
import { emptyResume, newBullet, newExperience } from "@/features/resume/lib/schema";
import { flushStudio, useStudioStore } from "@/features/resume/lib/store/resume-store";

// A write before the saved studio loads would replace it.
async function loadStudio(): Promise<void> {
  if (!useStudioStore.persist.hasHydrated()) await useStudioStore.persist.rehydrate();
}

export async function openStudioWithFile(file: File, retry?: () => void): Promise<boolean> {
  await loadStudio();
  if (!(await roomForResume(retry))) return false;
  handOffUpload(file);
  useStudioStore.getState().setStep("upload");
  flushStudio();
  return true;
}

export async function openStudioWithLines(
  lines: readonly string[],
  retry?: () => void,
): Promise<boolean> {
  await loadStudio();
  if (!(await roomForResume(retry))) return false;
  const { addResume, setStep } = useStudioStore.getState();
  const bullets = lines.map((line) => newBullet(line.slice(0, CHAR_LIMITS.bullet)));
  addResume({ ...emptyResume(), source: "import", experience: [{ ...newExperience(), bullets }] });
  track("resume_imported", { source: "paste" });
  setStep("fix");
  flushStudio();
  return true;
}
