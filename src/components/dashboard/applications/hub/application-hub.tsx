"use client";

import { PenLine, Trash2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { errorMessage } from "@/components/account/errors";
import { useProTools } from "@/components/account/pro-tools";
import { openFeaturePrompt } from "@/components/account/upgrade-prompt";
import { Logo } from "@/components/board/logo";
import { ROUTES } from "@/components/site/routes";
import { useNow } from "@/components/studio/use-now";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { undoToast } from "@/components/ui/undo-toast";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { api, isApiError } from "@/lib/api/client";
import type { Application } from "@/lib/applications/schema";
import { followsUp } from "@/lib/applications/follow-up";
import { nextStep, type ApplicationStatus } from "@/lib/applications/status";
import { copyLetter, type ApplicationThread } from "@/lib/applications/thread";
import { savedJobText } from "@/lib/insights/saved-job";
import { resumeTitle } from "@/lib/resume/ops";
import { useResumeList, useStudioHydrated } from "@/lib/store/resume-store";
import { LazyWriteDialog } from "../../letters/lazy-write-dialog";
import { forgetWritings } from "../../letters/use-writings";
import { useJobFacts } from "../../jobs/use-job-facts";
import { LazyApplicationDialog } from "../lazy-application-dialog";
import { useStudioActions } from "../../use-studio-actions";
import type { ApplicationDialogTarget } from "../application-dialog";
import { FollowUpChip } from "../follow-up-chip";
import { StatusMenu } from "../status-menu";
import {
  changeApplication,
  commitDelete,
  hideApplication,
  restoreApplication,
  useApplications,
} from "../use-applications";
import { formatDay } from "../../i18n";
import { sentLine } from "../copy";
import { useStatusMenuCopy } from "../use-status-copy";
import { hubLetters, LettersCard } from "./hub-letters";
import { JobCard, NotesCard, ResumeSentCard, StepsCard } from "./hub-sections";
import s from "./hub.module.css";
import { nextStepLine, timelineSteps } from "./timeline";

type Load =
  | { status: "loading" }
  | { status: "missing" }
  | { status: "error"; message: string }
  | { status: "ready"; thread: ApplicationThread };

export function ApplicationHub({ applicationId }: { applicationId: string }) {
  const t = useMessages("applications");
  const { hub } = t;
  const format = useFormat();
  const statusCopy = useStatusMenuCopy();
  const router = useRouter();
  const now = useNow();
  const hydrated = useStudioHydrated();
  const resumes = useResumeList();
  const actions = useStudioActions();
  const pro = useProTools();
  const { items } = useApplications();
  const [load, setLoad] = useState<Load>({ status: "loading" });
  const [attempt, setAttempt] = useState(0);
  const [dialog, setDialog] = useState<ApplicationDialogTarget | null>(null);
  const [writing, setWriting] = useState<{ key: number; open: boolean } | null>(null);

  useEffect(() => {
    let live = true;
    api.applicationThread(applicationId).then(
      ({ thread }) => {
        if (live) setLoad({ status: "ready", thread });
      },
      (error: unknown) => {
        if (!live) return;
        setLoad(
          isApiError(error, "not_found")
            ? { status: "missing" }
            : { status: "error", message: errorMessage(error) },
        );
      },
    );
    return () => {
      live = false;
    };
  }, [applicationId, attempt]);

  const reload = useCallback(() => setAttempt((count) => count + 1), []);

  const thread = load.status === "ready" ? load.thread : null;
  const application: Application | null =
    items.find((item) => item.id === applicationId) ?? thread?.application ?? null;
  const sentId = application?.resumeId ?? null;
  const sent = useMemo(
    () => (sentId ? (resumes.find((resume) => resume.id === sentId) ?? null) : null),
    [sentId, resumes],
  );
  const copy = sent?.tailor ? sent : null;
  const letters = useMemo(
    () => (thread ? hubLetters(thread.writings, copy, copyLetter(copy)) : []),
    [thread, copy],
  );
  const steps = useMemo(
    () => (application && thread ? timelineSteps(application, thread.history) : []),
    [application, thread],
  );

  function setStatus(target: Application, status: ApplicationStatus) {
    changeApplication(target, { status }).then(
      () => reload(),
      (error: unknown) =>
        toast({ title: hub.cantChange, description: errorMessage(error), variant: "error" }),
    );
  }

  function write() {
    if (pro === false) {
      openFeaturePrompt("letter");
      return;
    }
    setWriting((current) => ({ key: (current?.key ?? 0) + 1, open: true }));
  }

  function remove(target: Application) {
    hideApplication(target);
    router.push(ROUTES.dashboardApplications);
    undoToast({
      title: hub.deleted,
      description: target.company,
      onUndo: () => {
        restoreApplication(target);
        router.push(`${ROUTES.dashboardApplications}/${encodeURIComponent(target.id)}`);
      },
      onCommit: (options) => {
        commitDelete(target, options).catch((error: unknown) =>
          toast({ title: hub.cantDelete, description: errorMessage(error), variant: "error" }),
        );
      },
    });
  }

  const next = application ? nextStep(application.status) : null;
  const titles = useMemo(
    () => new Map(resumes.map((resume) => [resume.id, { title: resumeTitle(resume) }])),
    [resumes],
  );
  const { logoOf } = useJobFacts([], application ? [application.company] : []);
  const day = (at: number) => formatDay(format, at, now || at);

  return (
    <div className={s.page}>
      <header>
        <Link href={ROUTES.dashboardApplications} className={s.back}>
          {hub.back}
        </Link>
        {application ? (
          <div className={s.head}>
            <div className={s.who}>
              <Logo
                company={application.company}
                src={logoOf(application.company)}
                className={s.logo}
              />
              <div className="min-w-0">
                <h1>{application.company}</h1>
                {application.role ? <p className={s.role}>{application.role}</p> : null}
                <ul className={s.facts}>
                  <li>{fmt(hub.applied, { day: day(application.appliedAt) })}</li>
                  {application.interviewAt ? (
                    <li>
                      <b>{fmt(hub.interview, { day: day(application.interviewAt) })}</b>
                    </li>
                  ) : null}
                  {application.resumeId ? (
                    <li>{fmt(hub.sent, { sent: sentLine(application, titles, t) })}</li>
                  ) : null}
                </ul>
              </div>
            </div>
            <div className={s.actions}>
              <StatusMenu
                application={application}
                onChange={(status) => setStatus(application, status)}
                copy={statusCopy}
              />
              {next ? (
                <Button onClick={() => setStatus(application, next.status)}>
                  {application.status === "applied" || application.status === "interview"
                    ? t.next[application.status]
                    : next.label}
                </Button>
              ) : null}
            </div>
          </div>
        ) : null}
      </header>

      {load.status === "loading" || !hydrated ? (
        <div aria-busy className="flex flex-col gap-6">
          <span className="sr-only" role="status">
            {hub.loading}
          </span>
          <Skeleton aria-hidden className="h-12 w-72 max-w-full" />
          <div aria-hidden className="grid gap-6 lg:grid-cols-3">
            <Skeleton className="h-72 rounded-2xl bg-surface lg:col-span-2 app:border app:border-border" />
            <Skeleton className="h-72 rounded-2xl bg-surface app:border app:border-border" />
          </div>
        </div>
      ) : load.status === "missing" ? (
        <Alert
          variant="warn"
          title={hub.missing}
          action={
            <Link
              href={ROUTES.dashboardApplications}
              className="text-sm font-medium text-ink underline"
            >
              {hub.backTo}
            </Link>
          }
        >
          {hub.missingBody}
        </Alert>
      ) : load.status === "error" ? (
        <Alert
          variant="error"
          title={hub.didntLoad}
          action={
            <Button variant="secondary" size="sm" onClick={reload}>
              {hub.tryAgain}
            </Button>
          }
        >
          {load.message}
        </Alert>
      ) : thread && application ? (
        <>
          <StepsCard
            steps={steps}
            interviewAt={application.interviewAt}
            now={now}
            line={nextStepLine(application, now, t, format)}
            action={
              followsUp(application.status) ? (
                <FollowUpChip application={application} now={now} />
              ) : null
            }
          />

          <div className={s.grid}>
            <div>
              <LettersCard letters={letters} now={now} pro={pro} onWrite={write} />
              <NotesCard
                notes={application.notes}
                onEdit={() => setDialog({ kind: "edit", application })}
              />
            </div>
            <div>
              <JobCard
                application={application}
                job={thread.job}
                now={now}
                onEdit={() => setDialog({ kind: "edit", application })}
              />
              <ResumeSentCard application={application} sent={sent} onOpen={actions.open} />
            </div>
          </div>
          <div className={s.foot}>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setDialog({ kind: "edit", application })}
            >
              <PenLine aria-hidden />
              {hub.edit}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              className="text-(--paint-coral-ink) hover:bg-(--paint-coral-soft)"
              onClick={() => remove(application)}
            >
              <Trash2 aria-hidden />
              {hub.delete}
            </Button>
          </div>
        </>
      ) : null}

      <LazyApplicationDialog
        target={dialog}
        resumes={resumes}
        onClose={() => {
          setDialog(null);
          reload();
        }}
      />
      {/* Free accounts can't write here, so they skip loading the dialog's code. */}
      {pro === false && writing === null ? null : (
        <LazyWriteDialog
          key={writing?.key}
          open={writing !== null && writing.open && application !== null}
          resumes={resumes}
          start={
            application
              ? {
                  applicationId: application.id,
                  resumeId: sent?.id ?? null,
                  draft: {
                    title: application.role,
                    company: application.company,
                    link: thread?.job?.url || application.jobUrl,
                    text: savedJobText(copy),
                    paste: savedJobText(copy) !== "",
                  },
                }
              : undefined
          }
          onClose={() => setWriting((current) => current && { ...current, open: false })}
          onWritten={(written) => {
            setWriting((current) => current && { ...current, open: false });
            if (written.kind === "saved") {
              // The Letters page shows a cached list; dropping it lets the new letter appear there.
              forgetWritings();
              reload();
              toast({ title: hub.letterKept, variant: "success" });
            }
          }}
        />
      )}
    </div>
  );
}
