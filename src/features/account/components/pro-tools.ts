"use client";

import { trashWithUndo } from "@/components/ui/trash-with-undo";
import {
  applicationLimit,
  hasProTools,
  isPaidPlan,
  MAX_RESUMES_PER_USER,
  planIncludes,
  PLANS,
  PRO_TRIAL,
  resumeLimit,
  tailoredHasOwnSlot,
  type Feature,
  type PlanId,
  type ProTool,
  type ResumeSlot,
} from "@/config/plans";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { resumeTitle } from "@/features/resume/lib/ops";
import type { Resume } from "@/features/resume/lib/schema";
import { useStudioStore } from "@/features/resume/lib/store/resume-store";
import type { ReplaceOffer } from "./upgrade-dialog";
import { openFeaturePrompt, openFullPrompt, openUpgradePrompt } from "./upgrade-prompt";
import { currentPlan, useMe } from "./use-me";

// The routes enforce Pro tools; these only spare a refused request by offering the trial first.

export type Library = { resumes: Readonly<Record<string, Resume>>; order: readonly string[] };

// Signed out counts as Free, as currentPlan does; null until the account is read.
export function usePlan(): PlanId | null {
  const { me } = useMe();
  if (!me) return null;
  return me.user?.plan ?? "free";
}

export function useProTools(): boolean | null {
  const plan = usePlan();
  return plan === null ? null : hasProTools(plan);
}

export function useTryProLabel(): string {
  const { me } = useMe();
  const words = useMessages("app");
  if (me?.billing.trial === false) return words.seePro;
  return fmt(words.tryOffer, { plan: PLANS[PRO_TRIAL.plan].name, days: PRO_TRIAL.days });
}

export async function unlockProTool(tool: ProTool): Promise<boolean> {
  const plan = await currentPlan();
  if (plan === null || hasProTools(plan)) return true;
  openUpgradePrompt(tool);
  return false;
}

export async function unlockFeature(feature: Feature): Promise<boolean> {
  const plan = await currentPlan();
  if (plan === null || planIncludes(plan, feature)) return true;
  openFeaturePrompt(feature);
  return false;
}

const isSample = (resume: Resume | undefined) => resume?.source === "sample";
const isTailored = (resume: Resume | undefined) => resume?.source === "tailored";

// Free's own resumes: samples and tailored copies have slots of their own (the backup route agrees),
// so trying a sample or tailoring never uses up Free's resume.
export function ownResumeIds({ resumes, order }: Library): string[] {
  return order.filter(
    (id) => resumes[id] !== undefined && !isSample(resumes[id]) && !isTailored(resumes[id]),
  );
}

export function useOwnResumeCount(): number {
  return useStudioStore((s) => ownResumeIds(s).length);
}

// The backup route's count: samples (and Free's tailored copies) apart from the rest against the plan's number,
// and all of them against the ceiling. With no plan read, tailored copies count as resumes, the strictest count.
function resumeCounts(
  { resumes, order }: Library,
  plan: PlanId | null,
): { own: number; samples: number; total: number } {
  const live = order.filter((id) => resumes[id] !== undefined);
  const samples = live.filter((id) => isSample(resumes[id])).length;
  const apart = plan !== null && tailoredHasOwnSlot(plan);
  const tailored = apart ? live.filter((id) => isTailored(resumes[id])).length : 0;
  return { own: live.length - samples - tailored, samples, total: live.length };
}

// `plan` null: Free's number, counted strictly, so room there is room on every plan and the plan needn't be read.
export function hasResumeRoom(
  library: Library,
  plan: PlanId | null,
  slot: ResumeSlot = "own",
): boolean {
  const { own, samples, total } = resumeCounts(library, plan);
  if (total >= MAX_RESUMES_PER_USER) return false;
  if (slot === "tailored" && plan !== null && tailoredHasOwnSlot(plan)) return true;
  return (slot === "sample" ? samples : own) < resumeLimit(plan ?? "free");
}

export function noRoomForResume(plan: PlanId | null = null): boolean {
  return !hasResumeRoom(useStudioStore.getState(), plan);
}

function askPaidForRoom(plan: PlanId, sample: boolean): void {
  const { own, samples } = resumeCounts(useStudioStore.getState(), plan);
  openFullPrompt("resumes", sample ? samples : own);
}

// `replaceOld` trashes the old resume when called, so a flow can wait until it has the new one.
type AfterReplace = (replaceOld: () => boolean) => void;

// With exactly one resume of their own, Free can swap it out instead of upgrading.
export function askForResumeRoom(next?: AfterReplace): void {
  openUpgradePrompt("resumes", next ? replaceOffer(next) : undefined);
}

function replaceOffer(next: AfterReplace): ReplaceOffer | undefined {
  const state = useStudioStore.getState();
  const own = ownResumeIds(state);
  const old = own.length === 1 && own[0] ? state.resumes[own[0]] : undefined;
  if (!old) return undefined;
  return {
    title: resumeTitle(old),
    onReplace: () => next(() => trashWithUndo(old.id) || !noRoomForResume()),
  };
}

export async function roomForResume(retry?: () => void): Promise<boolean> {
  if (!noRoomForResume()) return true;
  const plan = await currentPlan();
  if (plan === null || !noRoomForResume(plan)) return true;
  if (isPaidPlan(plan)) {
    askPaidForRoom(plan, false);
    return false;
  }
  askForResumeRoom(
    retry &&
      ((replaceOld) => {
        if (replaceOld()) retry();
      }),
  );
  return false;
}

// On Free a tailored copy has a slot of its own; on a paid plan it counts as a resume.
export async function roomForTailoredCopy(): Promise<boolean> {
  const plan = await currentPlan();
  if (plan !== null && hasResumeRoom(useStudioStore.getState(), plan, "tailored")) return true;
  return roomForResume();
}

// A copy of the sample stays a sample, so it needs the sample's slot, not Free's resume.
export async function roomForCopyOf(resume: Resume): Promise<boolean> {
  if (isTailored(resume)) return roomForTailoredCopy();
  if (!isSample(resume)) return roomForResume();
  if (hasResumeRoom(useStudioStore.getState(), null, "sample")) return true;
  const plan = await currentPlan();
  if (plan === null || hasResumeRoom(useStudioStore.getState(), plan, "sample")) return true;
  if (isPaidPlan(plan)) askPaidForRoom(plan, true);
  else openUpgradePrompt("resumes");
  return false;
}

export async function roomForApplication(logged: number): Promise<boolean> {
  if (logged < applicationLimit("free")) return true;
  const plan = await currentPlan();
  if (plan === null || logged < applicationLimit(plan)) return true;
  if (isPaidPlan(plan)) openFullPrompt("tracker", logged);
  else openUpgradePrompt("tracker");
  return false;
}
