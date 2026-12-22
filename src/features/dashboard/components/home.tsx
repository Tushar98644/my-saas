"use client";

import { ViewLink } from "@/features/dashboard/components/view-link";
import { useMemo } from "react";
import { EmailUpdatesCard } from "@/features/notifications/components/email-updates";
import { BOARD_PATHS } from "@/features/board/components/ui/site-nav";
import { useMessages } from "@/i18n/client";
import { ownResumes } from "@/features/onboarding/lib/checklist";
import { useResumeList } from "@/features/resume/lib/store/resume-store";
import { useFirstLoadPending } from "@/features/resume/lib/sync/use-cloud-sync";
import { homeGreeting } from "./home/greeting";
import { NextStep } from "./home/next-step";
import { ResumeState } from "./home/resume-state";
import { HOME_LINK } from "./home/section";
import { Stages } from "./home/stages";
import { TopMatches } from "./home/top-matches";
import { useHomeMatches } from "./home/use-home-matches";
import { useUpNext } from "./home/use-up-next";
import { StartHere } from "./library/start-here";
import { PageHeader } from "./page-header";
import { useStudioActions } from "./use-studio-actions";

// The signed-in start page. Without a resume it's the place to add one; after that, the next step and today's state.
export function DashboardHome() {
  const t = useMessages("dashboard");
  const loading = useFirstLoadPending();
  const resumes = useResumeList();
  const actions = useStudioActions();
  const own = useMemo(() => ownResumes(resumes), [resumes]);
  const upNext = useUpNext();
  const matches = useHomeMatches(resumes, own);
  const mine = own.find((resume) => resume.tailor === null) ?? own[0];

  if (loading) return <p aria-busy className="min-h-96" />;
  const greeting = homeGreeting(own.length, t);
  const matchesShown = matches.status === "ready" && (matches.data?.jobs.length ?? 0) > 0;
  return (
    <div className="grid gap-10 pb-10 max-sm:gap-8">
      <PageHeader title={greeting.title} lead={greeting.message} />
      {mine ? (
        <>
          {upNext ? (
            <NextStep state={upNext} actions={actions} matchesShown={matchesShown} />
          ) : null}
          <div className="grid grid-cols-[minmax(0,1.75fr)_minmax(0,1fr)] items-start gap-x-7 gap-y-9 max-[960px]:grid-cols-1">
            <TopMatches matches={matches} />
            <div className="grid gap-8">
              <ResumeState resume={mine} studio={actions} />
              <Stages resumes={resumes} />
            </div>
          </div>
        </>
      ) : (
        <>
          <StartHere
            actions={actions}
            hasSample={resumes.some((resume) => resume.source === "sample")}
          />
          <p>
            <ViewLink href={BOARD_PATHS.jobs} className={HOME_LINK}>
              {t.home.browse}
            </ViewLink>
          </p>
          <Stages resumes={resumes} />
        </>
      )}
      <EmailUpdatesCard matchesShown={matchesShown} />
    </div>
  );
}
