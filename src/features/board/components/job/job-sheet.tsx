"use client";

import type { ComponentProps, ReactNode } from "react";
import { Lazy, lazyComponent, useLazy } from "@/components/ui/lazy";
import { Icon } from "../ui/icons";
import { Sheet, useNarrow } from "../ui/sheet";
import { useBoardWords } from "../ui/words";
import type { JobPanel } from "./job-panel";

// An open job; its code comes once the page is used, so it is there by the click.
const jobPanel = lazyComponent(() => import("./job-panel").then((m) => m.JobPanel));

export const LazyJobPanel = (props: ComponentProps<typeof JobPanel>) => (
  <Lazy loader={jobPanel} wanted props={props} />
);

// An open job on a phone: the whole screen, with one clear way back to the list.
export function JobSheet({
  job,
  onClose,
  children,
}: {
  job: { title: string } | null;
  onClose: () => void;
  children: ReactNode;
}) {
  const { t } = useBoardWords();
  useLazy(jobPanel, false);
  if (!useNarrow()) return null;
  return (
    <Sheet open={!!job} onClose={onClose} label={job?.title ?? t.jobs.job} kind="full">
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
        </div>
        {children}
      </div>
    </Sheet>
  );
}
