"use client";

import { PanelsTopLeft, PenLine } from "lucide-react";
import type { ReactNode } from "react";
import { Button, buttonClasses } from "@/components/ui/button";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { Application } from "@/lib/applications/schema";
import type { ApplicationThread } from "@/lib/applications/thread";
import { resumeTitle } from "@/lib/resume/ops";
import type { Resume } from "@/lib/resume/schema";
import { cn } from "@/lib/utils";
import { formatDay } from "../../i18n";
import paint from "../../my-jobs.module.css";
import { placeOnly } from "../../jobs/view";
import { columnOf } from "../board/board";
import { stagePaint } from "../board/stage-paint";
import s from "./hub.module.css";
import type { TimelineStep } from "./timeline";

export function HubCard({
  id,
  title,
  meta,
  children,
  className,
}: {
  id?: string;
  title: string;
  meta?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={cn(s.card, className)}>
      <header>
        <h2>{title}</h2>
        {meta ? <p>{meta}</p> : null}
      </header>
      {children}
    </section>
  );
}

// The steps taken and to come, each in its stage's paint, then what to do next in one line.
export function StepsCard({
  steps,
  interviewAt,
  now,
  line,
  action,
}: {
  steps: TimelineStep[];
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
      <ol className={s.steps}>
        {steps.map((step) => {
          const at = step.status === "interview" ? (interviewAt ?? step.at) : step.at;
          return (
            <li
              key={step.status}
              data-state={step.state}
              aria-current={step.state === "current" ? "step" : undefined}
              className={stagePaint(columnOf(step.status))}
            >
              <b>
                {t.statuses[step.status]}
                <span className="sr-only">
                  {step.state === "current"
                    ? hub.now
                    : step.state === "next"
                      ? hub.notYet
                      : hub.done}
                </span>
              </b>
              {at !== null ? (
                <small>{formatDay(format, at, now || at)}</small>
              ) : step.state === "done" ? (
                <small>{hub.noDate}</small>
              ) : null}
            </li>
          );
        })}
      </ol>
      <div className={s.nextStep}>
        <div>
          <h3 className={s.strong}>{hub.nextUp}</h3>
          <p>{line}</p>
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
  job: ApplicationThread["job"];
  now: number;
  onEdit: () => void;
}) {
  const { hub } = useMessages("applications");
  const format = useFormat();
  const url = job?.url || application.jobUrl;
  const place = job
    ? [job.remote ? hub.remote : "", placeOnly(job)].filter(Boolean).join(", ")
    : "";
  return (
    <HubCard title={hub.job}>
      <div>
        <p className={s.strong}>{job?.title || application.role || hub.roleNotNamed}</p>
        <p>{job?.company || application.company}</p>
        {place ? <p>{place}</p> : null}
        {job ? (
          <p>{fmt(hub.postedVia, { day: formatDay(format, job.postedAt, now || job.postedAt) })}</p>
        ) : null}
        {job?.closed ? (
          <p className={`${paint.tag} ${paint.coral} mt-2`}>{hub.postClosed}</p>
        ) : null}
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
      ) : (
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
            <p className={s.strong}>{resumeTitle(sent)}</p>
            {sent.tailor ? (
              <p className={`${paint.tag} ${paint.blue} mt-2`}>{hub.tailored}</p>
            ) : null}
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
