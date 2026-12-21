"use client";

import { create } from "zustand";
import type { Feature, ProTool } from "@/config/plans";
import type { KeptTool } from "@/features/billing/lib/usage/plan-limits-copy";
import { LazyUpgradeDialog } from "../lazy-dialogs";
import type { ReplaceOffer } from "./upgrade-dialog";

type Prompt = {
  open: boolean;
  tool?: ProTool;
  feature?: Feature;
  replace?: ReplaceOffer;
  held?: number;
};

const usePrompt = create<Prompt>(() => ({ open: false }));
// Replaced whole, so nothing of the last prompt stays in the next.
const show = (prompt: Omit<Prompt, "open">) => usePrompt.setState({ ...prompt, open: true }, true);

export function openUpgradePrompt(tool: ProTool, replace?: ReplaceOffer): void {
  show({ tool, replace });
}

// A paid plan at its number of resumes or applications; `held` is how many the account has.
export function openFullPrompt(tool: KeptTool, held: number): void {
  show({ tool, held });
}

export function openFeaturePrompt(feature: Feature): void {
  show({ feature });
}

export function UpgradePromptHost() {
  const current = usePrompt();
  return (
    <LazyUpgradeDialog
      open={current.open}
      onOpenChange={(open) => usePrompt.setState({ open })}
      tool={current.tool}
      feature={current.feature}
      replace={current.replace}
      held={current.held}
    />
  );
}
