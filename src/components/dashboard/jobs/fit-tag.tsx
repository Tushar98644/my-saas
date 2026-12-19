"use client";

import { useMessages } from "@/i18n/client";
import type { JobMatch } from "@/lib/job-feed/types";
import type { JobsMessages } from "../i18n";
import s from "../my-jobs.module.css";

// Each fit's paint: the mark on its tag, the line on top of its card and its meter.
export const FIT_PAINT = { strong: s.blue, good: s.sky, stretch: s.yellow, none: s.plain } as const;

export const fitPaint = (match: Pick<JobMatch, "label" | "blocked">): string =>
  (match.blocked ? s.coral : FIT_PAINT[match.label ?? "none"]) ?? "";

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
  return <span className={`${s.tag} ${fitPaint(match)}`}>{fitWords(match, t)}</span>;
}
