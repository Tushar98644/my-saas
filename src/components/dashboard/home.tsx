"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Suspense, useMemo } from "react";
import { useExtensionStatus } from "@/components/extension/use-extension-connection";
import { EmailUpdatesCard } from "@/components/notifications/email-updates";
import { RecapHome } from "@/components/recap/recap-home";
import { OttoMark } from "@/components/site/otto-mark";
import { ROUTES } from "@/components/site/routes";
import { preload, useLazy } from "@/components/ui/lazy";
import { Skeleton } from "@/components/ui/skeleton";
import { BRAND } from "@/config/brand";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { ownResumes } from "@/lib/setup/checklist";
import { useResumeList } from "@/lib/store/resume-store";
import { useFirstLoadPending } from "@/lib/sync/use-cloud-sync";
import { cn } from "@/lib/utils";
import { groupResumes } from "./group-resumes";
import { BoardSummary } from "./home/board-summary";
import { ExtensionStatus } from "./home/extension-status";
import { homeGreeting } from "./home/greeting";
import { MatchesCard } from "./home/matches-card";
import { UpNext, UpNextSkeleton } from "./home/up-next";
import { useHomeMatches } from "./home/use-home-matches";
import { useUpNext, type UpNext as UpNextState } from "./home/use-up-next";
import { recentResumes } from "./library";
import { NewResumeMenu } from "./new-resume-menu";
import { PageHeader } from "./page-header";
import { resumeSections } from "./page-code";
import { useStudioActions } from "./use-studio-actions";

preload(resumeSections);

// Two wide cards a row, so an even count fills the rows.
const RECENT = 4;

// The cards at the top already carry these two steps, so Up next doesn't repeat them.
function withoutCardSteps(state: UpNextState): UpNextState {
  const steps = state.steps.filter(
    (step) => step.kind !== "setup" || (step.id !== "extension" && step.id !== "matches"),
  );
  return { ...state, steps };
}

export function DashboardHome() {
  const t = useMessages("dashboard");
  const format = useFormat();
  const loading = useFirstLoadPending();
  const resumes = useResumeList();
  const actions = useStudioActions();
  const own = useMemo(() => ownResumes(resumes), [resumes]);
  const ownGroups = useMemo(() => groupResumes(own).length, [own]);
  const recent = useMemo(() => recentResumes(resumes, RECENT), [resumes]);
  const samples = resumes.filter((resume) => resume.source === "sample").length;
  const greeting = homeGreeting(
    { own: loading ? 0 : ownGroups, samples: loading ? 0 : samples },
    t,
    format,
  );
  const parts = useLazy(resumeSections, true);
  const upNext = useUpNext();
  const matches = useHomeMatches(resumes, own);
  const extension = useExtensionStatus();
  // Matches need a resume: until there is one, the first-run steps lead the page.
  const matching = !loading && own.length > 0;
  const matchesShown = matches.status === "ready" && (matches.data?.jobs.length ?? 0) > 0;

  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      <PageHeader
        eyebrow={
          <p
            className={cn(
              "flex items-center gap-2.5 font-mono text-xs/4 tracking-[0.08em] text-subtle uppercase",
              loading && "invisible",
            )}
          >
            <span
              aria-hidden
              className="flex size-6 shrink-0 items-center justify-center rounded-full bg-surface shadow-[var(--ring)]"
            >
              <OttoMark className="size-5" />
            </span>
            <span>
              <span className="font-medium text-ink">{BRAND.mascotName}</span>
              {greeting.meta ? <> · {greeting.meta}</> : null}
            </span>
          </p>
        }
        title={greeting.title}
        titleClassName={cn(loading && "invisible")}
        phrase={loading ? null : greeting.message}
        actions={<NewResumeMenu actions={actions} className="lg:hidden" />}
      >
        {loading ? <Skeleton className="mt-2 h-11 w-[30rem] max-w-full rounded-xl" /> : null}
      </PageHeader>

      {matching ? (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]">
          <MatchesCard matches={matches} />
          <ExtensionStatus status={extension} />
        </div>
      ) : null}

      {loading ? null : <EmailUpdatesCard matchesShown={matchesShown} />}

      {/* Until the steps are known nothing is drawn below them, so the page only grows downward. */}
      {upNext && !loading ? (
        <UpNext
          state={matching ? withoutCardSteps(upNext) : upNext}
          actions={actions}
          hasSample={samples > 0}
        />
      ) : matching ? null : (
        <UpNextSkeleton />
      )}
      {upNext && !loading ? (
        <>
          <BoardSummary resumes={resumes} />

          <Suspense fallback={null}>
            <RecapHome />
          </Suspense>

          {loading || resumes.length > 0 ? (
            <section aria-labelledby="recent-heading" className="flex flex-col gap-5">
              <div className="flex items-baseline justify-between gap-3">
                <h2
                  id="recent-heading"
                  className="font-sans text-2xl/8 font-semibold tracking-[-0.025em] text-ink"
                >
                  {t.home.recent}
                </h2>
                {resumes.length > RECENT ? (
                  <Link
                    href={ROUTES.dashboardResumes}
                    className="group inline-flex items-center gap-1 text-sm font-medium text-ink"
                  >
                    {fmt(t.home.viewAll, { count: format.number(resumes.length) })}
                    <ArrowRight
                      aria-hidden
                      className="size-4 text-muted transition-transform group-hover:translate-x-0.5"
                    />
                  </Link>
                ) : null}
              </div>
              {loading || !parts ? (
                <div className="grid gap-5 lg:grid-cols-2" aria-hidden>
                  {[0, 1].map((index) => (
                    <Skeleton
                      key={index}
                      className="h-96 rounded-2xl bg-surface app:border app:border-border"
                    />
                  ))}
                </div>
              ) : (
                <parts.ResumeGrid
                  resumes={recent}
                  all={resumes}
                  actions={actions}
                  cheer={false}
                  wide
                />
              )}
            </section>
          ) : null}
        </>
      ) : null}
    </div>
  );
}
