"use client";

import { useMessages } from "@/i18n/client";
import type { JobMatch } from "@/features/jobs/lib/feed/types";
import type { JobsMessages } from "@/features/dashboard/components/i18n";
import { PAINT, TAG } from "@/features/dashboard/components/paint";

// Each fit's paint: the mark on its tag, the line on top of its card and its meter.
const FIT_PAINT = {
  strong: PAINT.blue,
  good: PAINT.sky,
  stretch: PAINT.pink,
  none: PAINT.plain,
} as const;

export const fitPaint = (match: Pick<JobMatch, "label" | "blocked">): string =>
  match.blocked ? PAINT.coral : FIT_PAINT[match.label ?? "none"];

export function fitWords(
  match: Pick<JobMatch, "label" | "blocked">,
  { card }: JobsMessages,
): string {
  if (match.blocked) return card.blocked;
  if (match.label === null) return card.noOverlap;
  return { strong: card.strong, good: card.good, stretch: card.stretch }[match.label];
}

export function FitTag({ match }: { match: Pick<JobMatch, "label" | "blocked"> }) {
  const t = useMessages("jobs");
  return <span className={`${TAG} ${fitPaint(match)}`}>{fitWords(match, t)}</span>;
}
