"use client";

import { openView } from "@/features/dashboard/components/open-view";
import { useQuery } from "@tanstack/react-query";
import { PenLine, Trash2 } from "lucide-react";
import { ViewLink } from "@/features/dashboard/components/view-link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { deleteWithUndo } from "@/features/applications/components/undo";
import { failToast } from "@/features/account/components/fail-toast";
import { errorMessage } from "@/features/account/components/errors";
import { useProTools } from "@/features/account/components/upgrade/pro-tools";
import { useSessionUserId } from "@/features/account/components/sign-in/session-user";
import { openFeaturePrompt } from "@/features/account/components/upgrade/upgrade-prompt";
import { Logo } from "@/features/board/components/ui/logo";
import { ROUTES } from "@/components/site/routes";
import { useNow } from "@/features/studio/components/use-now";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "@/components/ui/toast";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { isApiError } from "@/lib/api/client";
import { useAppQueryClient } from "@/lib/queries/client";
import { applicationThreadQuery } from "@/lib/queries/options";
import type { Application } from "@/features/applications/lib/schema";
import { followsUp } from "@/features/applications/lib/follow-up";
import { nextStep, type ApplicationStatus } from "@/features/applications/lib/status";
import { applicationHref, copyLetter } from "@/features/applications/lib/thread";
import { savedJobText } from "@/features/applications/lib/saved-job";
import { resumeTitle } from "@/features/resume/lib/ops";
import { useResumeList, useStudioHydrated } from "@/features/resume/lib/store/resume-store";
import { useOlderCopies } from "@/features/resume/lib/sync/older-copies";
import { bringCopy } from "@/features/resume/lib/sync/use-cloud-sync";
import { LazyWriteDialog } from "@/features/letters/components/lazy-write-dialog";
import { forgetWritings } from "@/features/letters/components/use-writings";
import { useJobFacts } from "@/features/jobs/components/use-job-facts";
import { LazyApplicationDialog } from "../lazy-application-dialog";
import { useStudioActions } from "@/features/dashboard/components/use-studio-actions";
import type { ApplicationDialogTarget } from "../application-dialog";
import { FollowUpChip } from "../follow-up-chip";
import { StatusMenu } from "../status-menu";
import { changeApplication, useApplications } from "../use-applications";
import { formatDay } from "@/features/dashboard/components/i18n";
import { sentLine } from "../copy";
import { useStatusMenuCopy } from "../use-status-copy";
import { hubLetters, LettersCard } from "./hub-letters";
import { JobCard, NotesCard, ResumeSentCard, StepsCard } from "./hub-sections";
import { nextStepLine, timelineSteps } from "./timeline";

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
  const userId = useSessionUserId();
  const {
    data: thread,
    error,
    refetch,
  } = useQuery(
    { ...applicationThreadQuery(userId ?? "", applicationId), enabled: userId !== null },
    useAppQueryClient(),
  );
  const reload = () => void refetch();
  const [dialog, setDialog] = useState<ApplicationDialogTarget | null>(null);
  const [writing, setWriting] = useState<{ key: number; open: boolean } | null>(null);

  const application: Application | null =
    items.find((item) => item.id === applicationId) ?? thread?.application ?? null;
  const sentId = application?.resumeId ?? null;
  const sent = useMemo(
    () => (sentId ? (resumes.find((resume) => resume.id === sentId) ?? null) : null),
    [sentId, resumes],
  );
  const copy = sent?.tailor ? sent : null;
  // Sent with a copy this browser only knows by name: its letter and job post show once it's here.
  const older = useOlderCopies().some(({ id }) => id === sentId) ? sentId : null;
  useEffect(() => {
    if (older) void bringCopy(older);
  }, [older]);
  const letters = useMemo(
    () => (thread ? hubLetters(thread.writings, copy, copyLetter(copy)) : []),
    [thread, copy],
  );
  const steps = useMemo(
    () => (application && thread ? timelineSteps(application, thread.history) : []),
    [application, thread],
  );

  function setStatus(target: Application, status: ApplicationStatus) {
    changeApplication(target, { status }).then(reload, (error: unknown) =>
      failToast(hub.cantChange, error),
    );
  }

  function write() {
    if (pro === false) {
      openFeaturePrompt("letter");
      return;
    }
    setWriting((current) => ({ key: (current?.key ?? 0) + 1, open: true }));
  }

  const go = (href: string) => {
    if (!openView(href)) router.push(href);
  };

  function remove(target: Application) {
    deleteWithUndo(target, {
      title: hub.deleted,
      cantDelete: hub.cantDelete,
      onUndo: () => go(applicationHref(target.id)),
    });
    go(ROUTES.dashboardApplications);
  }

  const next = application ? nextStep(application.status) : null;
  const titles = useMemo(
    () => new Map(resumes.map((resume) => [resume.id, { title: resumeTitle(resume) }])),
    [resumes],
  );
  const { logoOf } = useJobFacts([], application ? [application.company] : []);
  const day = (at: number) => formatDay(format, at, now || at);

  return (
    <div className="flex flex-col gap-6">
      <header>
        <ViewLink
          href={ROUTES.dashboardApplications}
          className="text-[15px]/6 font-medium text-(--paint-blue-ink) underline-offset-3 hover:underline"
        >
          {hub.back}
        </ViewLink>
        {application ? (
          <div className="mt-3.5 flex flex-wrap items-start justify-between gap-x-7 gap-y-4.5 max-sm:mt-1">
            <div className="flex min-w-0 flex-[1_1_26rem] items-start gap-5 max-sm:basis-full max-sm:gap-3.5">
              <Logo
                company={application.company}
                src={logoOf(application.company)}
                className="size-17 rounded-2xl text-[24px] max-sm:size-13 max-sm:rounded-[13px] [&_img]:size-13 max-sm:[&_img]:size-9.75"
              />
              <div className="min-w-0">
                <h1 className="text-[42px]/[1.1] wrap-anywhere text-(--ink) max-sm:text-[34px]">
                  {application.company}
                </h1>
                {application.role ? (
                  <p className="mt-1 text-[18px]/6.5 font-medium text-(--ink) max-sm:text-[17px]">
                    {application.role}
                  </p>
                ) : null}
                <ul className="mt-1.5 flex flex-wrap gap-x-4.5 gap-y-0.75 text-[15px]/5.75 text-(--ink-2)">
                  <li>{fmt(hub.applied, { day: day(application.appliedAt) })}</li>
                  {application.interviewAt ? (
                    <li>
                      <b className="font-semibold text-(--ink)">
                        {fmt(hub.interview, { day: day(application.interviewAt) })}
                      </b>
                    </li>
                  ) : null}
                  {application.resumeId ? (
                    <li>{fmt(hub.sent, { sent: sentLine(application, titles, t) })}</li>
                  ) : null}
                </ul>
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2 max-sm:w-full max-sm:*:min-h-11">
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

      {(!thread && !error) || !hydrated ? (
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
      ) : isApiError(error, "not_found") ? (
        <Alert
          variant="warn"
          title={hub.missing}
          action={
            <ViewLink
              href={ROUTES.dashboardApplications}
              className="text-sm font-medium text-ink underline"
            >
              {hub.backTo}
            </ViewLink>
          }
        >
          {hub.missingBody}
        </Alert>
      ) : error ? (
        <Alert
          variant="error"
          title={hub.didntLoad}
          action={
            <Button variant="secondary" size="sm" onClick={reload}>
              {hub.tryAgain}
            </Button>
          }
        >
          {errorMessage(error)}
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

          <div className="grid grid-cols-[minmax(0,1fr)_372px] items-start gap-5 max-lg:grid-cols-1">
            <div className="grid min-w-0 gap-5">
              <LettersCard letters={letters} now={now} pro={pro} onWrite={write} />
              <NotesCard
                notes={application.notes}
                onEdit={() => setDialog({ kind: "edit", application })}
              />
            </div>
            <div className="grid min-w-0 gap-5 max-lg:-order-1">
              <JobCard
                application={application}
                job={thread.job}
                now={now}
                onEdit={() => setDialog({ kind: "edit", application })}
              />
              <ResumeSentCard application={application} sent={sent} onOpen={actions.open} />
            </div>
          </div>
          <div className="flex flex-wrap gap-2 max-sm:w-full max-sm:*:min-h-11">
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
