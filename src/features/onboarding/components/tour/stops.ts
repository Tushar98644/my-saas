import type { Messages } from "@/i18n/messages";
import type { Resume } from "@/features/resume/lib/schema";
import type { StudioStep } from "@/features/resume/lib/store/resume-store";
import { planStudioTour, type StudioStopId } from "./studio-plan";
import {
  downloadControl,
  fixAllButton,
  fixStepShown,
  fixWithOttoButton,
  lineRow,
  readTextPanel,
  tailorControl,
} from "./targets";
import type { TourStop } from "./tours";

type Copy = Pick<TourStop, "title" | "body">;

export type TourCopy = Messages["onboarding"];

export function studioStops({
  step,
  resume,
  hasReport,
  setStep,
  copy,
}: {
  step: StudioStep;
  resume: Resume;
  hasReport: boolean;
  setStep: (step: StudioStep) => void;
  copy: TourCopy;
}): TourStop[] | null {
  const plan = planStudioTour({ step, resume, hasReport });
  if (!plan) return null;
  const STUDIO_COPY: Record<StudioStopId, Copy> = copy.studio;

  const onFix = {
    screen: "fix",
    enter: () => setStep("fix"),
    ready: fixStepShown,
  } satisfies Partial<TourStop>;

  const stops: Record<StudioStopId, TourStop> = {
    "read-text": {
      id: "read-text",
      ...STUDIO_COPY["read-text"],
      target: readTextPanel,
      shape: "card",
      screen: "review",
      enter: () => setStep("review"),
      ready: () => readTextPanel() !== null,
    },
    "fix-with-otto": {
      id: "fix-with-otto",
      ...STUDIO_COPY["fix-with-otto"],
      target: () => {
        const all = fixAllButton();
        if (all) return all;
        const row = lineRow(plan.flaggedLineIds) ?? lineRow(plan.lineIds);
        return row ? fixWithOttoButton(row) : null;
      },
      shape: "control",
      reveal: true,
      ...onFix,
    },
    tailor: {
      id: "tailor",
      ...STUDIO_COPY.tailor,
      target: tailorControl,
      shape: "control",
      ...onFix,
    },
    download: {
      id: "download",
      ...STUDIO_COPY.download,
      target: downloadControl,
      shape: "control",
      ...onFix,
    },
  };

  return plan.stops.map((id) => stops[id]);
}
