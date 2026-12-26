"use client";

import { PanelsTopLeft, PenLine } from "lucide-react";
import type { ReactNode } from "react";
import { Button, buttonClasses } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { Application } from "@/features/applications/lib/schema";
import type { ApplicationThread } from "@/features/applications/lib/thread";
import { resumeTitle } from "@/features/resume/lib/ops";
import type { Resume } from "@/features/resume/lib/schema";
import { cn } from "@/lib/utils";
import { formatDay } from "@/features/dashboard/components/i18n";
import { PAINT, TAG } from "@/features/dashboard/components/paint";
import { placeOnly } from "@/features/jobs/components/view";
import { columnOf } from "../board/board";
import { stagePaint } from "../board/stage-paint";
import type { TimelineStep } from "./timeline";

const STRONG = "text-[16px]/6 font-semibold wrap-anywhere text-(--ink)";

export function HubCard({
  id,
  title,
  meta,
  children,
}: {
  id?: string;
  title: string;
  meta?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="flex scroll-mt-22.5 flex-col gap-3.5 rounded-2xl border border-(--line) bg-white px-6 pt-5.5 pb-6 text-[15px]/[1.55] text-(--ink-2) max-sm:p-4.5"
    >
      <header className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="font-sans text-[17px]/6.5 font-semibold text-(--ink)">{title}</h2>
        {meta ? <p className="text-[14.5px]">{meta}</p> : null}
      </header>
      {children}
    </section>
  );
}

export function StepsCard({
  steps,
  pending,
  interviewAt,
  now,
  line,
  action,
}: {
  steps: TimelineStep[];
  pending: boolean;
  interviewAt: number | null;
  now: number;
  line: string;
  action: ReactNode;
}) {
  const t = useMessages("applications");
  const { hub } = t;
  const format = useFormat();
  return (
    <HubCard title={hub.timeline}>
      <ol className="grid auto-cols-fr grid-flow-col gap-2.5 max-sm:gap-1.5">
        {steps.map((step) => {
          const at = step.status === "interview" ? (interviewAt ?? step.at) : step.at;
          const day = at !== null ? formatDay(format, at, now || at) : null;
          const when = day ?? (step.state === "done" && !pending ? hub.noDate : null);
          return (
            <li
              key={step.status}
              aria-current={step.state === "current" ? "step" : undefined}
              className={cn(
                "border-t-4 pt-3",
                step.state === "next" ? "border-[#e3e4eb]" : "border-(--tag)",
                stagePaint(columnOf(step.status)),
              )}
            >
              <b
                className={cn(
                  "block text-[15.5px]/5.75 max-sm:text-[14.5px]",
                  step.state === "next" ? "text-(--ink-2)" : "text-(--ink)",
                  step.state === "current" ? "font-semibold" : "font-medium",
                )}
              >
                {t.statuses[step.status]}
                <span className="sr-only">
                  {step.state === "current"
                    ? hub.now
                    : step.state === "next"
                      ? hub.notYet
                      : hub.done}
                </span>
              </b>
              {when ? (
                <small className="text-[14px]/5 text-(--ink-2) tabular-nums">{when}</small>
              ) : null}
            </li>
          );
        })}
      </ol>
      <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5 border-t border-(--line) pt-4.5">
        <div className="flex-[1_1_22rem]">
          <h3 className={STRONG}>{hub.nextUp}</h3>
          <p className="mt-0.5 max-w-[68ch]">{line}</p>
        </div>
        {action}
      </div>
    </HubCard>
  );
}

export function JobCard({
  application,
  job,
  now,
  onEdit,
}: {
  application: Application;
  job: ApplicationThread["job"] | undefined;
  now: number;
  onEdit: () => void;
}) {
  const { hub } = useMessages("applications");
  const format = useFormat();
  const waiting = job === undefined && application.jobId !== null;
  const url = job?.url || application.jobUrl;
  const place = job
    ? [job.remote ? hub.remote : "", placeOnly(job)].filter(Boolean).join(", ")
    : "";
  return (
    <HubCard title={hub.job}>
      <div>
        <p className={STRONG}>{job?.title || application.role || hub.roleNotNamed}</p>
        <p>{job?.company || application.company}</p>
        {place ? <p>{place}</p> : null}
        {job ? (
          <p>{fmt(hub.postedVia, { day: formatDay(format, job.postedAt, now || job.postedAt) })}</p>
        ) : null}
        {waiting ? <Skeleton className="mt-1.5 h-10 w-44" /> : null}
        {job?.closed ? <p className={`${TAG} ${PAINT.coral} mt-2`}>{hub.postClosed}</p> : null}
      </div>
      {url ? (
        <a
          href={url}
          target="_blank"
          rel="noopener"
          className={buttonClasses({ variant: "secondary", size: "sm", className: "self-start" })}
        >
          {hub.openPost}
          <span className="sr-only">{hub.newTab}</span>
        </a>
      ) : waiting ? null : (
        <div className="flex flex-col items-start gap-2">
          <p>{hub.noLink}</p>
          <Button variant="ghost" size="sm" onClick={onEdit}>
            <PenLine aria-hidden />
            {hub.addLink}
          </Button>
        </div>
      )}
    </HubCard>
  );
}

export function ResumeSentCard({
  application,
  sent,
  onOpen,
}: {
  application: Application;
  sent: Resume | null;
  onOpen: (id: string, step: "fix" | "download") => void;
}) {
  const { hub } = useMessages("applications");
  return (
    <HubCard title={hub.resumeSent}>
      {sent ? (
        <>
          <div className="min-w-0">
            <p className={STRONG}>{resumeTitle(sent)}</p>
            {sent.tailor ? <p className={`${TAG} ${PAINT.blue} mt-2`}>{hub.tailored}</p> : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={() => onOpen(sent.id, "fix")}>
              <PanelsTopLeft aria-hidden />
              {hub.openStudio}
            </Button>
            <Button variant="ghost" size="sm" onClick={() => onOpen(sent.id, "download")}>
              {hub.download}
            </Button>
          </div>
        </>
      ) : (
        <p>
          {application.resumeId
            ? application.resumeTitle
              ? fmt(hub.notInBrowserTitled, { title: application.resumeTitle })
              : hub.notInBrowser
            : hub.notInOtto}
        </p>
      )}
    </HubCard>
  );
}

export function NotesCard({ notes, onEdit }: { notes: string; onEdit: () => void }) {
  const { hub } = useMessages("applications");
  return (
    <HubCard title={hub.notes}>
      {notes ? <p className="whitespace-pre-line text-ink">{notes}</p> : <p>{hub.notesHint}</p>}
      <Button variant="ghost" size="sm" className="self-start" onClick={onEdit}>
        <PenLine aria-hidden />
        {notes ? hub.editNotes : hub.addNotes}
      </Button>
    </HubCard>
  );
}
