"use client";

import { useMemo, useSyncExternalStore } from "react";
import { ArrowLeft, ArrowRight, SearchX } from "lucide-react";
import { openUpgradePrompt } from "@/features/account/components/upgrade/upgrade-prompt";
import { Otto } from "@/components/mascot/otto";
import { OttoWorking } from "@/components/mascot/otto-working";
import { OttoMark } from "@/components/site/otto-mark";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import { rich } from "@/i18n/rich";
import { cn } from "@/lib/utils";
import {
  peekQueuedJob,
  queuedJobVersion,
  subscribeQueuedJob,
} from "@/features/tailor/components/session";
import { NewResumeMenu } from "@/features/dashboard/components/new-resume-menu";
import type { StudioActions } from "@/features/dashboard/components/use-studio-actions";
import { MAP_PANEL_HEIGHT, splitLead } from "./view";

export const JOB_PANEL =
  "flex flex-col divide-y divide-border rounded-2xl border border-border bg-surface";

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
    <div className="flex min-w-0 items-start gap-3">
      <OttoMark className="mt-0.5 size-6 shrink-0" />
      <div aria-live="polite" aria-atomic className="min-w-0 flex-1">
        {message ? (
          <p className="text-[17px]/7 font-semibold tracking-[-0.01em] text-pretty text-ink tabular-nums">
            {busy ? <Spinner className="mr-2 inline-block size-4 align-[-0.125em]" /> : null}
            {lead}
            {rest ? <span className="font-normal tracking-normal text-muted"> {rest}</span> : null}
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

export function LookingForSkeleton() {
  return (
    <div aria-hidden className="flex flex-wrap items-center gap-2">
      {["w-20", "w-28", "w-40", "w-32"].map((width) => (
        <Skeleton key={width} className={cn("h-9 rounded-full pointer-coarse:h-11", width)} />
      ))}
    </div>
  );
}

export function NoResumeYet({ actions, reading }: { actions: StudioActions; reading: boolean }) {
  const { page, otto } = useMessages("jobs");
  const version = useSyncExternalStore(subscribeQueuedJob, queuedJobVersion, () => 0);
  // eslint-disable-next-line react-hooks/exhaustive-deps -- the version says when the kept job changed
  const queued = useMemo(() => peekQueuedJob(), [version]);
  const held = queued?.title && queued.company ? queued : null;
  return (
    <section
      aria-labelledby="jobs-empty"
      className="flex flex-col items-center rounded-2xl border border-border bg-surface px-6 py-14 text-center"
    >
      <Otto pose="read" size={128} />
      <div aria-live="polite" aria-busy={reading} className={cn(reading && "invisible")}>
        <h2 id="jobs-empty" data-app-title="" className="mt-5 text-[28px]/9 text-balance text-ink">
          {held ? fmt(page.heldTitle, { company: held.company }) : page.emptyTitle}
        </h2>
        <p className="mx-auto mt-2 max-w-md text-base/6 text-pretty text-muted">
          {held ? fmt(otto.held, { title: held.title }) : otto.noResume}
        </p>
      </div>
      <div className="mt-6">
        <NewResumeMenu actions={actions} />
      </div>
    </section>
  );
}

function CardSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-3.5 px-4 py-4 sm:px-5 sm:py-5">
      <div className="flex gap-3 sm:gap-4">
        <Skeleton className="size-12 shrink-0 rounded-xl" />
        <div className="flex min-w-0 flex-1 flex-col gap-2 pt-1">
          <Skeleton className="h-4 w-72 max-w-full" />
          <Skeleton className="h-3.5 w-56 max-w-full" />
          <Skeleton className="mt-1.5 h-4 w-40 max-w-full" />
        </div>
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-8 w-36 rounded-full" />
        <Skeleton className="h-8 w-28 rounded-full" />
      </div>
    </div>
  );
}

export function LoadingMatches() {
  const { page } = useMessages("jobs");
  return (
    <div aria-busy className="flex min-h-80 flex-col items-center justify-center px-6 py-12">
      <OttoWorking
        task="match"
        layout="stack"
        delayMs={250}
        detail={
          <>
            {page.matchingDetail}
            <Spinner className="mx-auto mt-4 block size-5" />
          </>
        }
      />
    </div>
  );
}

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

export function MapSkeleton() {
  const { map } = useMessages("jobs");
  return (
    <div className="xl:sticky xl:top-8">
      <span className="sr-only" role="status">
        {map.loading}
      </span>
      <div
        aria-hidden
        className={cn("rounded-2xl border border-border bg-(--surface-2)", MAP_PANEL_HEIGHT)}
      />
    </div>
  );
}

export function NoFilterMatches({ onClear }: { onClear: () => void }) {
  const { page } = useMessages("jobs");
  return (
    <div className="flex flex-col items-center gap-3 px-4 py-10 text-center sm:px-5">
      <SearchX aria-hidden className="size-6 text-(--paint-blue)" />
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
    <section
      aria-labelledby="jobs-more"
      className="flex flex-col items-start gap-4 rounded-2xl border border-border bg-surface px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
    >
      <div className="min-w-0">
        <h2 id="jobs-more" data-app-title="" className="text-lg/6 text-ink">
          {copy.title}
        </h2>
        <p className="text-sm/5 text-pretty text-muted">{copy.body}</p>
      </div>
      <Button
        size="sm"
        onClick={() => openUpgradePrompt("jobs")}
        className="shrink-0 max-sm:min-h-11 max-sm:w-full"
      >
        {tryPro}
      </Button>
    </section>
  );
}
