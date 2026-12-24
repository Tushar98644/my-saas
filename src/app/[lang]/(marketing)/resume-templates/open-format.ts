import { openFormat } from "@/features/resume/components/formats/apply-format";
import type { TemplateId } from "@/features/resume/lib/schema";
import { flushStudio, useStudioStore } from "@/features/resume/lib/store/resume-store";

// Any format opens here: the download step is where the plan applies.
export async function openFormatInStudio(id: TemplateId): Promise<void> {
  // A write before the saved studio loads would replace it.
  if (!useStudioStore.persist.hasHydrated()) await useStudioStore.persist.rehydrate();
  openFormat(useStudioStore.getState(), id);
  flushStudio();
}
