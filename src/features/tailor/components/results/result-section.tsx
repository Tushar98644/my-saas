"use client";

import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";
import { CARD, CARD_TITLE } from "../panel";

export type ResultSectionProps = {
  id?: string;
  title: ReactNode;
  meta?: ReactNode;
  children: ReactNode;
};

// One closed row: its name, a few quiet words, and everything else once it's opened.
export function ResultSection({ id, title, meta, children }: ResultSectionProps) {
  return (
    <details id={id} className={cn("group/fold scroll-mt-24", CARD)}>
      <summary className="group/row flex min-h-13.5 cursor-pointer list-none items-center gap-3 rounded-[17px] px-5 py-2.5 [&::-webkit-details-marker]:hidden">
        <h2
          className={cn(
            CARD_TITLE,
            "flex-1 tracking-normal group-hover/row:text-(--paint-blue-ink)",
          )}
        >
          {title}
        </h2>
        {meta ? <span className="text-[13.5px] leading-[20px] text-(--ink-2)">{meta}</span> : null}
        <ChevronDown
          aria-hidden
          className="size-4 flex-none text-(--ink-3) transition-transform ease-[ease] group-open/fold:rotate-180"
        />
      </summary>
      <div className="flex flex-col gap-4 px-5 pt-0.5 pb-5 text-(--ink)">{children}</div>
    </details>
  );
}
