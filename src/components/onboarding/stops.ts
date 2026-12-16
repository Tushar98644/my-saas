import type { Format } from "@/i18n/intl";
import type { Messages } from "@/i18n/messages";
import type { Resume } from "@/lib/resume/schema";
import { countText } from "@/components/studio/count";
import type { StudioStep } from "@/lib/store/resume-store";
import { planStudioTour, type StudioStopId } from "./studio-plan";
import {
  askButton,
  downloadControl,
  extensionCard,
  fixStepShown,
  fixWithOttoButton,
  lineRow,
  matchesCard,
  readTextPanel,
  sectionLink,
  setupList,
  tailorControl,
} from "./targets";
import type { TourStop } from "./tours";

type Copy = Pick<TourStop, "title" | "body">;

export type TourCopy = Messages["onboarding"];

export type DashboardStopId = "setup" | "matches" | "extension" | "jobs" | "applications" | "ask";

// The count comes from the setup rows the Up next card really shows (3 on Free, more on Pro).
export function setupStopCopy(copy: TourCopy, format: Format, steps: number | null): Copy {
  const { setup } = copy.dashboard;
  if (!steps || steps < 1) return { title: setup.title, body: setup.none };
  return { title: setup.title, body: countText(format, setup.steps, steps) };
}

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

export function dashboardStops({
  setupSteps = null,
  copy,
  format,
}: {
  setupSteps?: number | null;
  copy: TourCopy;
  format: Format;
}): TourStop[] {
  const DASHBOARD_COPY: Record<Exclude<DashboardStopId, "setup">, Copy> = copy.dashboard;
  const section = (id: "jobs" | "applications"): TourStop => ({
    id,
    ...DASHBOARD_COPY[id],
    target: () => sectionLink(id),
    shape: "control",
    screen: "home",
  });
  // The first-run steps, the two features and the assistant (the tour shows four at most), then where they lead.
  return [
    {
      id: "setup",
      ...setupStopCopy(copy, format, setupSteps),
      target: setupList,
      shape: "card",
      screen: "home",
    },
    {
      id: "matches",
      ...DASHBOARD_COPY.matches,
      target: matchesCard,
      shape: "card",
      screen: "home",
    },
    {
      id: "extension",
      ...DASHBOARD_COPY.extension,
      target: extensionCard,
      shape: "card",
      screen: "home",
    },
    {
      id: "ask",
      ...DASHBOARD_COPY.ask,
      target: askButton,
      shape: "control",
      screen: "home",
    },
    section("jobs"),
    section("applications"),
  ];
}
