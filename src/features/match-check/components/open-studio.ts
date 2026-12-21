import { roomForResume } from "@/features/account/components/upgrade/pro-tools";
import { CHAR_LIMITS } from "@/features/studio/components/editor/limits";
import { setTailorDraft, type TailorDraft } from "@/features/tailor/components/session";
import { openSample } from "@/features/studio/components/upload/sample-start";
import { handOffUpload } from "@/features/studio/components/upload/upload-handoff";
import { track } from "@/lib/analytics/client";
import { emptyResume, newBullet, newExperience } from "@/features/resume/lib/schema";
import { flushStudio, useStudioStore } from "@/features/resume/lib/store/resume-store";

export type StudioHandoff = { job: TailorDraft } & (
  { file: File } | { text: string; sample: boolean }
);

// A write before the saved studio loads would replace it.
async function loadStudio(): Promise<void> {
  if (!useStudioStore.persist.hasHydrated()) await useStudioStore.persist.rehydrate();
}

// Same as the dashboard's upload button: room for the resume first, then the studio opens on Upload with the file.
export async function openStudioWithFile(file: File, retry?: () => void): Promise<boolean> {
  await loadStudio();
  if (!(await roomForResume(retry))) return false;
  handOffUpload(file);
  useStudioStore.getState().setStep("upload");
  flushStudio();
  return true;
}

// Pasted text goes through the upload's rule-based reader and opens on Fix; the job post waits in Tailor.
export async function openStudioWith(handoff: StudioHandoff, retry?: () => void): Promise<boolean> {
  if ("file" in handoff) {
    if (!(await openStudioWithFile(handoff.file, retry))) return false;
    setTailorDraft(handoff.job);
    return true;
  }
  await loadStudio();
  // The sample has a slot of its own, so it never needs room for another resume.
  if (!handoff.sample && !(await roomForResume(retry))) return false;
  const { addResume, setStep } = useStudioStore.getState();
  if (handoff.sample) {
    if (openSample().created) track("resume_imported", { source: "sample" });
  } else {
    const { heuristicParse } = await import("@/features/resume/lib/heuristic-parse");
    addResume(heuristicParse(handoff.text));
    track("resume_imported", { source: "paste" });
  }
  setStep("fix");
  setTailorDraft(handoff.job);
  flushStudio();
  return true;
}

// The bullet checker's lines open on Fix as one job's bullets; the job's name and dates stay the visitor's to add.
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
