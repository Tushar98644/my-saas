"use client";

import type { ReactNode } from "react";
import { Icon } from "../icons";
import { Sheet } from "../sheet";
import { useBoardWords } from "../words";

// An open job on a phone: the whole screen, with one clear way back to the list.
export function JobSheet({
  open,
  title,
  onClose,
  onPrevious,
  onNext,
  children,
}: {
  open: boolean;
  title: string;
  onClose: () => void;
  // The jobs before and after it in the list; null at an end, left out when there is no list.
  onPrevious?: (() => void) | null;
  onNext?: (() => void) | null;
  children: ReactNode;
}) {
  const { t } = useBoardWords();
  return (
    <Sheet open={open} onClose={onClose} label={title} kind="full">
      <div className="b-job-sheet flex h-full flex-col">
        <div className="flex h-14 flex-none items-center border-b border-rule px-2">
          <button
            type="button"
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[10px] px-3 text-[15px] font-medium text-neutral-950 hover:bg-[#eef0f7] max-sm:h-11 max-sm:min-w-11"
            onClick={onClose}
          >
            <Icon name="back" size={18} />
            {t.jobs.backToJobs}
          </button>
          {onPrevious === undefined ? null : (
            <div className="ml-auto flex gap-0.5">
              <button
                className="inline-flex min-h-9.5 cursor-pointer items-center gap-1 rounded-[10px] px-2.5 text-[13.5px] font-medium whitespace-nowrap text-neutral-950 hover:not-disabled:bg-[#eef2f8] disabled:cursor-default disabled:text-[#8a8f99] max-sm:min-h-11"
                type="button"
                disabled={!onPrevious}
                onClick={() => onPrevious?.()}
              >
                {t.jobs.previous}
              </button>
              <button
                className="inline-flex min-h-9.5 cursor-pointer items-center gap-1 rounded-[10px] px-2.5 text-[13.5px] font-medium whitespace-nowrap text-neutral-950 hover:not-disabled:bg-[#eef2f8] disabled:cursor-default disabled:text-[#8a8f99] max-sm:min-h-11"
                type="button"
                disabled={!onNext}
                onClick={() => onNext?.()}
              >
                {t.jobs.next}
                <Icon name="next" size={17} />
              </button>
            </div>
          )}
        </div>
        {children}
      </div>
    </Sheet>
  );
}
