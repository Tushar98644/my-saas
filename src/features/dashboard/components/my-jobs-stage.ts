import { ROUTES } from "@/components/site/routes";
import type { BoardColumn } from "@/features/applications/components/board/board";

// The stages an address can open the board on, and home counts; Closed is always at the board's foot.
export const STAGE_TABS = [
  "to_apply",
  "applied",
  "interview",
  "offer",
] as const satisfies readonly BoardColumn[];
export type StageTab = (typeof STAGE_TABS)[number];

export function stageFrom(value: unknown): StageTab | undefined {
  return STAGE_TABS.find((stage) => stage === value);
}

export function stageHref(stage: StageTab): string {
  return `${ROUTES.dashboardApplications}?stage=${stage}`;
}
