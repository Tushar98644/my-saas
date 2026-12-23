"use client";

import { toast } from "@/components/ui/toast";
import { trashWithUndo } from "@/components/ui/trash-with-undo";
import {
  applicationLimit,
  hasProTools,
  isPaidPlan,
  MAX_RESUMES_PER_USER,
  MAX_TAILORED_COPIES,
  planIncludes,
  resumeLimit,
  type Feature,
  type PlanId,
  type ProTool,
  type ResumeSlot,
} from "@/config/plans";
import { pageMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { resumeTitle } from "@/features/resume/lib/ops";
import type { Resume } from "@/features/resume/lib/schema";
import { useStudioStore } from "@/features/resume/lib/store/resume-store";
import { olderCopies } from "@/features/resume/lib/sync/older-copies";
import type { ReplaceOffer } from "./upgrade-dialog";
import { openFeaturePrompt, openFullPrompt, openUpgradePrompt } from "./upgrade-prompt";
import { currentPlan, useMe } from "../use-me";

// The routes enforce Pro tools; these only spare a refused request by offering Pro first.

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

// Resumes of their own: samples and tailored copies have places apart (the backup route agrees), so neither ever takes
// a resume's.
function ownResumeIds({ resumes, order }: Library): string[] {
  return order.filter(
    (id) => resumes[id] !== undefined && !isSample(resumes[id]) && !isTailored(resumes[id]),
  );
}

export function useOwnResumeCount(): number {
  return useStudioStore((s) => ownResumeIds(s).length);
}

// The backup route's counts, each against a number of its own, and all of them against the ceiling. Tailored copies are
// counted wherever they are: the older ones are only in the account.
function resumeCounts({ resumes, order }: Library): Record<ResumeSlot | "total", number> {
  const live = order.flatMap((id) => resumes[id] ?? []);
  const sample = live.filter(isSample).length;
  const here = live.filter(isTailored).length;
  const tailored = here + olderCopies().length;
  const own = live.length - sample - here;
  return { own, sample, tailored, total: own + sample + tailored };
}

// `plan` null: Free's number, so room there is room on every plan and the plan needn't be read.
function hasResumeRoom(library: Library, plan: PlanId | null, slot: ResumeSlot = "own"): boolean {
  const counts = resumeCounts(library);
  if (counts.total >= MAX_RESUMES_PER_USER) return false;
  if (slot === "tailored") return counts.tailored < MAX_TAILORED_COPIES;
  return counts[slot] < resumeLimit(plan ?? "free");
}

export function noRoomForResume(plan: PlanId | null = null): boolean {
  return !hasResumeRoom(useStudioStore.getState(), plan);
}

function askPaidForRoom(sample: boolean): void {
  const counts = resumeCounts(useStudioStore.getState());
  openFullPrompt("resumes", sample ? counts.sample : counts.own);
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
    askPaidForRoom(false);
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

// Asked before Otto starts too, so no use is spent on a copy there is no place for.
export function noRoomForTailoredCopy(): boolean {
  return !hasResumeRoom(useStudioStore.getState(), null, "tailored");
}

export function copiesFullText(): string {
  const words = pageMessages()?.messages.otto?.full.copies;
  return fmt(words ?? COPIES_FULL, { limit: MAX_TAILORED_COPIES });
}

const COPIES_FULL =
  "Your account keeps {limit} tailored copies. Delete some old ones to make room.";

export function roomForTailoredCopy(): boolean {
  if (!noRoomForTailoredCopy()) return true;
  toast({ title: copiesFullText(), variant: "error" });
  return false;
}

// A copy of the sample stays a sample, so it needs the sample's slot, not Free's resume.
export async function roomForCopyOf(resume: Resume): Promise<boolean> {
  if (isTailored(resume)) return roomForTailoredCopy();
  if (!isSample(resume)) return roomForResume();
  if (hasResumeRoom(useStudioStore.getState(), null, "sample")) return true;
  const plan = await currentPlan();
  if (plan === null || hasResumeRoom(useStudioStore.getState(), plan, "sample")) return true;
  if (isPaidPlan(plan)) askPaidForRoom(true);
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
