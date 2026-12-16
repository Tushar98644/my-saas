"use client";

import { Flame } from "lucide-react";
import { useFormat } from "@/i18n/client";
import type { PluralForms } from "@/i18n/types";
import { cn } from "@/lib/utils";

// The page's top right: a flame and the days in a row, grey until the first day counts.
export function StreakBadge({ days, label }: { days: number; label: PluralForms }) {
  const format = useFormat();
  const text = format.plural(label, days);
  return (
    <span
      role="img"
      aria-label={text}
      title={text}
      className={cn(
        "inline-flex h-9 items-center gap-1.5 rounded-full px-3 font-mono text-sm font-medium tabular-nums",
        days > 0 ? "bg-fail-soft text-fail-ink" : "bg-(--surface-2) text-subtle",
      )}
    >
      <Flame aria-hidden className={cn("size-4", days > 0 && "fill-current")} />
      {format.number(days)}
    </span>
  );
}
