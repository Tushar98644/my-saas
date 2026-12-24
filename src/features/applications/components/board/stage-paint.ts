import { PAINT } from "@/features/dashboard/components/paint";
import type { BoardColumn } from "./board";

const STAGE_PAINT: Record<BoardColumn, string> = {
  to_apply: PAINT.sky,
  applied: PAINT.blue,
  interview: PAINT.iris,
  offer: PAINT.pink,
  closed: PAINT.plain,
};

export const stagePaint = (stage: BoardColumn): string => STAGE_PAINT[stage];

export const STEP_PILL =
  "relative inline-flex min-h-7 items-center rounded-full border border-transparent bg-(--tag-soft) px-2.75 text-[13px] font-medium text-(--tag-ink) transition-[border-color] hover:border-(--tag) max-lg:min-h-8.5 max-lg:px-3.5 max-lg:text-[13.5px] max-lg:after:absolute max-lg:after:-inset-1.5";
