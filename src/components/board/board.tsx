"use client";

import { useRef, useState } from "react";
import type { StartupLinks } from "@/lib/board/startup-links";
import { cn } from "@/lib/utils";
import { alertReturn } from "./alert-choice";
import { ApplyWindow } from "./apply-window";
import { Browse } from "./browse";
import { CLEAR_FILTERS, FilterSide } from "./filters";
import { HomeSearch } from "./home-search";
import { JobAlert } from "./job-alert";
import { JobList } from "./job-list";
import { JobPanel } from "./job-panel";
import { JobSheet } from "./job-sheet";
import { OttoDirector, Tracker } from "./otto-director";
import { OttoNote } from "./otto-note";
import { Rail } from "./rail";
import { BOARD_PATHS, SiteNav, useBoardHref } from "./site-nav";
import { tourJob } from "./tour-job";
import type { DirectorBoard } from "./tour-script";
import { EMPTY_QUERY, type BoardJob, type BoardResponse } from "./types";
import { useHome } from "./use-home";
import { useBoardWords } from "./words";

// The home page: search, filters, the list, and the open job or the side column.
export function JobBoard({
  initial,
  startups = null,
  fixture = false,
  emailsOn = true,
}: {
  // The newest jobs, written into the page; a search in the address loads its own.
  initial: BoardResponse | null;
  // The startup jobs pages, linked under the list.
  startups?: StartupLinks | null;
  fixture?: boolean;
  // Whether this server sends the weekly jobs email (the job alert says so when it doesn't).
  emailsOn?: boolean;
}) {
  const list = useRef<HTMLDivElement>(null);
  const home = useHome(initial, fixture, list);
  const linkTo = useBoardHref();
  const { t } = useBoardWords();
  const [tracking, setTracking] = useState<BoardJob | null>(null);
  const { state, open, fit, alert, viewer, narrow, search } = home;
  const { data, sample } = state;
  const { openJob, openOne } = open;

  const director: DirectorBoard = {
    ready: data !== null,
    setQ: (q) => home.draft({ q }),
    setWhere: (where) => home.draft({ where }),
    reset: () => home.setQuery(EMPTY_QUERY),
    setSample: home.setSample,
    pickJob: () => tourJob(home.jobs)?.id ?? null,
    setPlaying: open.setPlaying,
    closePanel: () => openOne(null),
    setApplying: open.setApplying,
    track: async () => {
      if (!openJob) return;
      setTracking(openJob);
      await new Promise((r) => setTimeout(r, 2800));
      setTracking(null);
    },
  };

  const panel = openJob ? (
    <JobPanel
      job={openJob}
      sample={sample}
      fit={sample ? null : fit.real(openJob.id)}
      fitLocked={fit.mine.locked && !!fit.mine.hasResume && !sample}
      tab={open.tab}
      onTab={(tab) => {
        open.setPlaying(false);
        open.setTab(tab);
      }}
      onClose={() => openOne(null)}
      onApply={() => open.setApplying(true)}
      onOpenJob={open.openOther}
      playing={open.playing}
    />
  ) : null;
  const apply =
    open.applying && openJob ? (
      <ApplyWindow job={openJob} onClose={() => open.setApplying(false)} />
    ) : null;

  return (
    <div className="board">
      <SiteNav active="jobs" fixture={fixture} />
      <JobAlert
        open={alert.open}
        onClose={alert.close}
        prefill={home.searched}
        countries={(data?.facets.country ?? []).map((c) => c.code)}
        signInHref={() =>
          linkTo(BOARD_PATHS.signIn, fixture, { next: alertReturn(window.location.href) })
        }
        arrived={alert.back}
        hasResume={fit.mine.hasResume}
        emailsOn={emailsOn}
        fixture={fixture}
      />
      <main id="board-top" className="mx-auto max-w-340 px-10 max-sm:px-3 max-sm:[--edge:12px]">
        <HomeSearch home={home} />
        <div
          className={cn(
            "b-board grid grid-cols-[220px_minmax(0,1fr)_300px] items-start gap-7 pt-5 pb-6 max-wide:grid-cols-1 max-wide:pt-3 max-sm:pt-1.5",
            openJob &&
              "b-open wide:gap-6 wide:max-[1361px]:grid-cols-[minmax(0,1fr)_minmax(0,580px)] min-[1361px]:grid-cols-[220px_minmax(0,1fr)_minmax(0,600px)]",
          )}
        >
          <FilterSide
            query={state.query}
            facets={data?.facets ?? null}
            onChange={(patch) => void search(patch)}
          />
          <JobList home={home} list={list} />
          {panel && !narrow ? (
            panel
          ) : (
            <Rail
              data={data}
              note={
                <OttoNote
                  pending={viewer.loading || (!!viewer.user && fit.mine.hasResume === null)}
                  signedIn={!!viewer.user}
                  hasResume={!!fit.mine.hasResume}
                  byFit={home.best.on}
                  newToday={data?.newToday ?? 0}
                  onFit={() => home.sortBy("fit")}
                />
              }
              companyHref={(slug) => linkTo(`${BOARD_PATHS.company}/${slug}`, fixture)}
              companiesHref={linkTo(BOARD_PATHS.companies, fixture)}
            />
          )}
        </div>
        <Browse
          facets={initial?.facets ?? (home.filtered ? null : (data?.facets ?? null))}
          startups={startups}
          onPick={(patch) => {
            openOne(null);
            home.toTop();
            void search({ ...CLEAR_FILTERS, q: "", where: "", ...patch });
          }}
        />
      </main>

      {narrow ? (
        <JobSheet
          open={!!openJob}
          onClose={() => openOne(null)}
          title={openJob?.title ?? t.jobs.job}
        >
          {panel}
          {apply}
        </JobSheet>
      ) : (
        apply
      )}
      {tracking ? <Tracker job={tracking} /> : null}
      <OttoDirector board={director} />
    </div>
  );
}
