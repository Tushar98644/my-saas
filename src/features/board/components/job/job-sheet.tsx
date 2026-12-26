"use client";

import type { ComponentProps, ReactNode } from "react";
import { Lazy, lazyComponent, useLazy } from "@/components/ui/lazy";
import { fmt } from "@/i18n/fmt";
import type { BoardJob } from "../data/types";
import { titleText } from "../ui/format";
import { Icon } from "../ui/icons";
import { Logo } from "../ui/logo";
import { Sheet, useNarrow } from "../ui/sheet";
import { useBoardWords } from "../ui/words";
import type { JobPanel } from "./job-panel";

const jobPanel = lazyComponent(() => import("./job-panel").then((m) => m.JobPanel));

export const LazyJobPanel = (props: ComponentProps<typeof JobPanel>) => (
  <Lazy loader={jobPanel} wanted props={props} />
);

// The panel's head, kept here so the phone sheet can draw it while the panel's code is on its way.
export function JobHead({ job, children }: { job: BoardJob; children?: ReactNode }) {
  const words = useBoardWords();
  return (
    <div className="flex items-start gap-3.5 pt-5 pr-5 pb-3 pl-5.5 max-sm:in-[.b-job-sheet]:px-4 max-sm:in-[.b-job-sheet]:pt-4 max-sm:in-[.b-job-sheet]:pb-2.5 max-sm:in-[.b-job-sheet]:[&_.b-logo]:hidden [&_h2]:m-0 [&_h2]:font-title [&_h2]:text-[30px] [&_h2]:leading-[1.08] [&_h2]:font-normal [&_h2]:text-balance max-sm:in-[.b-job-sheet]:[&_h2]:text-[26px] [&_p]:mt-1.25 [&_p]:text-[13.5px] [&_p]:text-neutral-600">
      <Logo company={job.company} src={job.logo} />
      <div className="min-w-0 flex-1">
        <p className="mb-1 flex flex-wrap gap-x-3 gap-y-0 text-[13.5px] text-neutral-600">
          <b className="font-semibold text-neutral-950">{job.company}</b>
          <span>
            {job.places
              ? fmt(words.t.panel.places, { place: job.place, count: words.n(job.places) })
              : job.place}
          </span>
          <span>{words.ago(job.postedAt)}</span>
        </p>
        <h2>{titleText(job.title)}</h2>
      </div>
      {children}
    </div>
  );
}

export function JobSheet({
  job,
  onClose,
  children,
}: {
  job: BoardJob | null;
  onClose: () => void;
  children: ReactNode;
}) {
  const { t } = useBoardWords();
  const ready = useLazy(jobPanel, false) !== null;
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
        {job && !ready ? <JobHead job={job} /> : null}
        {children}
      </div>
    </Sheet>
  );
}
