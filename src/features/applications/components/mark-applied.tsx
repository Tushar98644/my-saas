"use client";

import { ViewLink } from "@/features/dashboard/components/view-link";
import { useMemo, useRef, useState } from "react";
import { create } from "zustand";
import { loggedToast } from "@/features/applications/components/undo";
import { failToast } from "@/features/account/components/fail-toast";
import { roomForApplication } from "@/features/account/components/upgrade/pro-tools";
import { Button, buttonClasses } from "@/components/ui/button";
import { Lazy, lazyComponent, useOpenedOnce } from "@/components/ui/lazy";
import type { Application } from "@/features/applications/lib/schema";
import { STATUS_NAMES, type ApplicationStatus } from "@/features/applications/lib/status";
import { fmt } from "@/i18n/format";
import englishShared from "@/data/texts/en/jobs-shared.json";
import { applicationForCopy, applicationHref, copyJobId } from "@/features/applications/lib/thread";
import { resumeTitle } from "@/features/resume/lib/ops";
import type { Resume } from "@/features/resume/lib/schema";
import { useResumeList } from "@/features/resume/lib/store/resume-store";
import type { ApplicationDialogTarget } from "./application-dialog";
import { prefillFor } from "./form";
import { StatusIcon } from "./status-menu";
import { addApplication, useApplications } from "./use-applications";
import { formatDay } from "./view";

const applicationDialog = lazyComponent(() =>
  import("./application-dialog-anywhere").then((m) => m.ApplicationDialogAnywhere),
);

const useCheering = create<{ resumeId: string | null }>(() => ({ resumeId: null }));
const setCheering = (resumeId: string | null) => useCheering.setState({ resumeId });

export function useCopyApplication(resume: Resume): Application | null {
  const { items } = useApplications();
  return useMemo(() => applicationForCopy(items, resume), [items, resume]);
}

export function useJustApplied(resumeId: string): boolean {
  return useCheering((cheering) => cheering.resumeId === resumeId);
}

export type MarkAppliedCopy = {
  words: (typeof englishShared)["applied"];
  statuses: Record<ApplicationStatus, string>;
  day: (timestamp: number) => string;
};

// The studio has no messages provider yet, so it reads these; the dashboard passes its own.
const englishCopy: MarkAppliedCopy = {
  words: englishShared.applied,
  statuses: STATUS_NAMES,
  day: (timestamp) => formatDay(timestamp, timestamp),
};

export function MarkApplied({
  resume,
  describedBy,
  copy = englishCopy,
  label,
  variant = "secondary",
  size = "sm",
}: {
  resume: Resume;
  describedBy?: string;
  copy?: MarkAppliedCopy;
  // Its words and look where it answers a question: "Yes, I applied".
  label?: string;
  variant?: "primary" | "secondary";
  size?: "sm" | "md";
}) {
  const { words } = copy;
  const { items } = useApplications();
  const resumes = useResumeList();
  const [target, setTarget] = useState<ApplicationDialogTarget | null>(null);
  const dialogWanted = useOpenedOnce(target !== null);
  const [saving, setSaving] = useState(false);
  const opened = useRef(0);
  const latest = useMemo(() => applicationForCopy(items, resume), [items, resume]);

  async function markApplied() {
    if (!(await roomForApplication(items.length))) return;
    const known = prefillFor(resume, null);
    if (!known.company) {
      opened.current += 1;
      setTarget({ kind: "add", key: opened.current, resumeId: resume.id });
      return;
    }
    setSaving(true);
    try {
      const application = await addApplication({
        resumeId: resume.id,
        resumeTitle: resumeTitle(resume).slice(0, 200),
        jobId: copyJobId(resume),
        ...known,
        appliedAt: Date.now(),
        status: "applied",
      });
      setCheering(resume.id);
      loggedToast(application, {
        title: fmt(words.marked, { company: application.company }),
        remind: (at) => fmt(words.remind, { day: copy.day(at) }),
        cantUndo: words.cantUndo,
        onUndo: () => {
          if (useCheering.getState().resumeId === resume.id) setCheering(null);
        },
      });
    } catch (error) {
      failToast(words.cantLog, error);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {latest ? (
        <ViewLink
          href={applicationHref(latest.id)}
          aria-describedby={describedBy}
          className={buttonClasses({
            variant: "ghost",
            size: "sm",
            className: "text-muted hover:text-ink",
          })}
        >
          <StatusIcon status={latest.status} />
          {copy.statuses[latest.status]}
          <span className="sr-only">{words.open}</span>
        </ViewLink>
      ) : (
        <Button
          variant={variant}
          size={size}
          aria-describedby={describedBy}
          loading={saving}
          onClick={() => void markApplied()}
        >
          {label ?? words.mark}
        </Button>
      )}
      <Lazy
        loader={applicationDialog}
        wanted={dialogWanted}
        props={{ target, resumes, onClose: () => setTarget(null) }}
      />
    </>
  );
}
