"use client";

import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

const SLOW_MS = 160;

export function useSlow(loading: boolean): boolean {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const timer = window.setTimeout(() => setSlow(true), SLOW_MS);
    return () => {
      window.clearTimeout(timer);
      setSlow(false);
    };
  }, [loading]);
  return loading && slow;
}

// Rows that are already on screen stay, dimmed, while the next answer loads: the bars are for an empty list.
export const keptRows = (kept: boolean): string =>
  cn("transition-opacity duration-150 ease-move", kept && "opacity-50");

const BAR = "block h-3 animate-wait rounded-md bg-[#eceff5]";

export function ListWaiting({
  label,
  rows = 8,
  plain = false,
}: {
  label: string;
  rows?: number;
  plain?: boolean;
}) {
  return (
    <div className="flex flex-col" role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => (
        <div
          key={i}
          className={cn(
            "grid gap-3.5 border-b border-rule px-5 py-4 max-sm:px-(--edge)",
            !plain && "grid-cols-[40px_1fr]",
          )}
          aria-hidden
        >
          {plain ? null : <i className="block size-10 animate-wait rounded-[10px] bg-[#eceff5]" />}
          <div className="grid content-start gap-2 pt-0.5">
            <i className={cn(BAR, "h-3.5 w-[58%]")} />
            <i className={cn(BAR, "w-[36%]")} />
            <i className={cn(BAR, "h-5 w-[48%]")} />
          </div>
        </div>
      ))}
    </div>
  );
}
