"use client";

import type { ReactNode } from "react";
import s from "./board.module.css";
import { Icon } from "./icons";
import e from "./jobs.module.css";
import { Sheet } from "./sheet";
import { useBoardWords } from "./words";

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
      <div className={s.jobSheet}>
        <div className={s.sheetBar}>
          <button type="button" className={s.back} onClick={onClose}>
            <Icon name="back" size={18} />
            {t.jobs.backToJobs}
          </button>
          {onPrevious === undefined ? null : (
            <div className={e.steps}>
              <button type="button" disabled={!onPrevious} onClick={() => onPrevious?.()}>
                {t.jobs.previous}
              </button>
              <button type="button" disabled={!onNext} onClick={() => onNext?.()}>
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
