"use client";

import { ArrowLeft, ArrowRight, Lock, SearchX } from "lucide-react";
import type { ReactNode } from "react";
import { openUpgradePrompt } from "@/components/account/upgrade-prompt";
import { Otto } from "@/components/mascot/otto";
import { OttoMark } from "@/components/site/otto-mark";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { useMessages } from "@/i18n/client";
import { rich } from "@/i18n/rich";
import { cn } from "@/lib/utils";
import { NewResumeMenu } from "../new-resume-menu";
import { PageHeader } from "../page-header";
import type { StudioActions } from "../use-studio-actions";
import { MAP_PANEL_HEIGHT, splitLead } from "./view";

// The job list (home page's Jobs map pane): one white panel, its rows split by hairlines.
export const JOB_PANEL =
  "flex flex-col divide-y divide-border rounded-[20px] border border-border bg-surface shadow-[var(--sh-1)]";

export function JobsHeader({ status, actions }: { status?: ReactNode; actions?: ReactNode }) {
  const { page } = useMessages("jobs");
  return <PageHeader title={page.title} lead={page.intro} eyebrow={status} actions={actions} />;
}

// The home page's small mono line over a pane's title: which list this is, then how fresh it is.
export function JobsStatus({ tab, meta }: { tab: string; meta: string | null }) {
  return (
    <p className="-mb-1 font-mono text-xs/4 font-medium tracking-[0.08em] text-muted uppercase">
      {tab}
      {meta ? <span className="tabular-nums"> · {meta}</span> : null}
    </p>
  );
}

// Digits with the separators each language groups them by: 1,114 or 1.114 or 1 114.
const NUMBER = /(\d(?:[\d,.  ]*\d)?)/;

// Numbers in Otto's line read as figures, not words.
function Figures({ text }: { text: string }) {
  return text.split(NUMBER).map((part, index) =>
    index % 2 === 1 ? (
      <span key={index} className="font-medium tabular-nums">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

// Otto's line at the top of the list panel: the first sentence leads, the rest follows quieter.
export function OttoLine({
  message,
  loading,
  busy = false,
}: {
  message: string | null;
  loading: boolean;
  busy?: boolean;
}) {
  const { lead, rest } = splitLead(message ?? "");
  return (
    <div className="flex items-start gap-3">
      <span
        aria-hidden
        className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-surface shadow-(--ring)"
      >
        <OttoMark className="size-5" />
      </span>
      <div aria-live="polite" aria-atomic className="min-w-0 flex-1">
        {message ? (
          <p className="text-[15.125px]/7 font-semibold tracking-[-0.01em] text-pretty text-ink">
            {busy ? <Spinner className="mr-2 inline-block size-4 align-[-0.125em]" /> : null}
            <Figures text={lead} />
            {rest ? (
              <span className="font-normal tracking-normal text-muted">
                {" "}
                <Figures text={rest} />
              </span>
            ) : null}
          </p>
        ) : loading ? (
          <div className="flex h-7 items-center">
            <Skeleton className="h-4 w-72 max-w-full" />
          </div>
        ) : null}
      </div>
    </div>
  );
}

// The "Looking for" row's place while the matches load: its keys, then its footnote.
export function LookingForSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-1.5">
        <Skeleton className="h-8 w-20 rounded-lg pointer-coarse:h-10" />
        <Skeleton className="h-8 w-28 rounded-lg pointer-coarse:h-10" />
        <Skeleton className="h-8 w-36 rounded-lg pointer-coarse:h-10" />
        <Skeleton className="h-8 w-24 rounded-lg pointer-coarse:h-10" />
      </div>
      <div className="flex h-5 items-center">
        <Skeleton className="h-3 w-80 max-w-full" />
      </div>
    </div>
  );
}

export function NoResumeYet({ actions }: { actions: StudioActions }) {
  const { page, otto } = useMessages("jobs");
  return (
    <div className="flex flex-col gap-8">
      <JobsHeader />
      <section
        aria-labelledby="jobs-empty"
        className="art-panel relative flex flex-col items-center rounded-[20px] px-6 py-14 text-center tint-sky sm:py-20"
      >
        <Otto pose="read" size={128} />
        <h2 id="jobs-empty" className="mt-6 font-sans text-lg/7 font-medium text-ink">
          {page.emptyTitle}
        </h2>
        <p className="mt-2 max-w-sm text-sm/6 text-pretty text-muted">{otto.noResume}</p>
        <div className="mt-6">
          <NewResumeMenu actions={actions} />
        </div>
      </section>
    </div>
  );
}

// Still under the Pro panel: a pulse there would read as loading.
function CardSkeleton({ still = false }: { still?: boolean }) {
  const bar = still ? "animate-none" : undefined;
  return (
    <div aria-hidden className="flex flex-col gap-3.5 px-4 py-4 sm:px-5 sm:py-5">
      <div className="flex gap-3 sm:gap-4">
        <Skeleton className={cn("size-9 shrink-0 rounded-[10px]", bar)} />
        <div className="flex min-w-0 flex-1 flex-col gap-2 pt-1">
          <Skeleton className={cn("h-4 w-72 max-w-full", bar)} />
          <Skeleton className={cn("h-3.5 w-56 max-w-full", bar)} />
          <Skeleton className={cn("mt-1.5 h-4 w-40 max-w-full", bar)} />
        </div>
        <Skeleton className={cn("h-7 w-24 shrink-0 rounded-lg max-sm:hidden", bar)} />
      </div>
      <div className="flex gap-2">
        <Skeleton className={cn("h-8 w-36", bar)} />
        <Skeleton className={cn("h-8 w-20", bar)} />
        <Skeleton className={cn("h-8 w-28", bar)} />
      </div>
    </div>
  );
}

// Skeleton rows inside the list panel, under its top.
export function LoadingRows() {
  const { page } = useMessages("jobs");
  return (
    <div aria-busy className="flex flex-col divide-y divide-border">
      <span className="sr-only" role="status">
        {page.loading}
      </span>
      {[0, 1, 2].map((index) => (
        <CardSkeleton key={index} />
      ))}
    </div>
  );
}

// The map panel's place while its code loads.
export function MapSkeleton() {
  const { map } = useMessages("jobs");
  return (
    <div className="xl:sticky xl:top-8">
      <span className="sr-only" role="status">
        {map.loading}
      </span>
      <div
        aria-hidden
        className={cn(
          "rounded-[20px] border border-border bg-(--surface-2) shadow-(--sh-1)",
          MAP_PANEL_HEIGHT,
        )}
      />
    </div>
  );
}

export function NoFilterMatches({ onClear }: { onClear: () => void }) {
  const { page } = useMessages("jobs");
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-10 text-center sm:px-5">
      <span
        aria-hidden
        className="flex size-10 items-center justify-center rounded-xl bg-(--surface-2) text-muted shadow-(--ring)"
      >
        <SearchX className="size-4.5" />
      </span>
      <div className="flex flex-col gap-1">
        <p className="text-[length:var(--text-15,0.9375rem)]/6 font-medium text-ink">
          {page.noFilterMatches}
        </p>
        <p className="text-sm/6 text-muted">{page.noFilterHint}</p>
      </div>
      <Button variant="secondary" size="sm" onClick={onClear}>
        {page.clearFilters}
      </Button>
    </div>
  );
}

export function JobsPager({
  page,
  pages,
  onGo,
  className,
}: {
  page: number;
  pages: number;
  onGo: (page: number) => void;
  className?: string;
}) {
  const t = useMessages("jobs").page;
  return (
    <nav
      aria-label={t.pages}
      className={cn("mt-2 flex items-center justify-between gap-3", className)}
    >
      <Button
        variant="secondary"
        size="sm"
        disabled={page <= 1}
        onClick={() => onGo(page - 1)}
        className="[&_svg]:transition-transform hover:[&_svg]:-translate-x-0.5"
      >
        <ArrowLeft aria-hidden />
        {t.previous}
      </Button>
      <p className="text-sm text-subtle tabular-nums">
        {rich(
          t.pageOf,
          { b: (chunk) => <span className="font-medium text-ink">{chunk}</span> },
          { page, pages },
        )}
      </p>
      <Button
        variant="secondary"
        size="sm"
        disabled={page >= pages}
        onClick={() => onGo(page + 1)}
        className="[&_svg]:transition-transform hover:[&_svg]:translate-x-0.5"
      >
        {t.next}
        <ArrowRight aria-hidden />
      </Button>
    </nav>
  );
}

export function MoreWithPro({
  copy,
  tryPro,
}: {
  copy: { title: string; body: string };
  tryPro: string;
}) {
  return (
    <section aria-labelledby="jobs-more" className="relative flex flex-col">
      {/* A short glimpse of the rows Pro would show, fading out under the card. */}
      <div
        aria-hidden
        className={cn(
          JOB_PANEL,
          "max-h-36 overflow-hidden mask-[linear-gradient(to_bottom,black,transparent)] opacity-70",
        )}
      >
        {[0, 1].map((index) => (
          <CardSkeleton key={index} still />
        ))}
      </div>
      <div className="-mt-20 flex flex-col items-start gap-4 rounded-[20px] border border-border bg-surface px-4 py-5 shadow-[var(--sh-3)] sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <div className="flex min-w-0 gap-3.5">
          <span
            aria-hidden
            className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-muted"
          >
            <Lock className="size-4" />
          </span>
          <div className="min-w-0">
            <h2 id="jobs-more" className="font-sans text-base/6 font-medium text-ink">
              {copy.title}
            </h2>
            <p className="mt-1 max-w-prose text-sm/6 text-pretty text-muted">{copy.body}</p>
          </div>
        </div>
        <Button onClick={() => openUpgradePrompt("jobs")} className="shrink-0 max-sm:w-full">
          {tryPro}
        </Button>
      </div>
    </section>
  );
}
