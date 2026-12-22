"use client";

import { useRef } from "react";
import { Lazy, lazyComponent } from "@/components/ui/lazy";
import type { StartupLinks } from "@/features/board/lib/startup-links";
import { cn } from "@/lib/utils";
import { alertReturn } from "./alert-choice";
import { Browse } from "./browse";
import { CLEAR_FILTERS } from "../search/filter-chips";
import { FilterSide } from "../search/filters";
import { HomeSearch } from "./home-search";
import { JobList } from "./job-list";
import { JobSheet, LazyJobPanel } from "../job/job-sheet";
import { BOARD_PATHS, useBoardHref } from "../ui/links";
import { OttoNote } from "./otto-note";
import { Rail } from "../search/rail";
import { SiteNav } from "../ui/site-nav";
import { Tour } from "../tour/tour";
import { EMPTY_QUERY, type BoardResponse } from "../data/types";
import { useHome } from "./use-home";

const jobAlert = lazyComponent(() => import("./job-alert").then((m) => m.JobAlert));

// The home page: search, filters, the list, and the open job or the side column.
export function JobBoard({
  initial,
  startups = null,
  emailsOn = true,
}: {
  // The newest jobs, written into the page; a search in the address loads its own.
  initial: BoardResponse | null;
  // The startup jobs pages, linked under the list.
  startups?: StartupLinks | null;
  // Whether this server sends the weekly jobs email (the job alert says so when it doesn't).
  emailsOn?: boolean;
}) {
  const list = useRef<HTMLDivElement>(null);
  const home = useHome(initial, list);
  const linkTo = useBoardHref();
  const { state, open, fit, alert, viewer, narrow, search, sample } = home;
  const { data } = state;
  const { openJob, openOne } = open;

  const panel = openJob ? (
    <LazyJobPanel
      job={openJob}
      sample={sample}
      fit={sample ? null : fit.real(openJob.id)}
      fitLocked={fit.mine.locked && !!fit.mine.hasResume && !sample}
      onClose={() => openOne(null)}
      onOpenJob={open.openOther}
    />
  ) : null;

  return (
    <div className="board">
      <SiteNav active="jobs" />
      {alert.box ? (
        <Lazy
          loader={jobAlert}
          wanted
          props={{
            onClose: alert.close,
            before: alert.box.before,
            prefill: home.searched,
            countries: (data?.facets.country ?? []).map((c) => c.code),
            signInHref: () =>
              linkTo(BOARD_PATHS.signIn, { next: alertReturn(window.location.href) }),
            hasResume: fit.mine.hasResume,
            emailsOn,
          }}
        />
      ) : null}
      <main id="board-top" className="mx-auto max-w-340 px-10 max-sm:px-3 max-sm:[--edge:12px]">
        <HomeSearch home={home} />
        <div
          className={cn(
            "b-board grid grid-cols-[220px_minmax(0,1fr)_300px] items-start gap-7 pt-5 pb-6 max-wide:grid-cols-1 max-wide:pt-3 max-sm:pt-1.5",
            openJob &&
              !narrow &&
              "b-open wide:max-[1280px]:grid-cols-[minmax(0,1fr)_540px] min-[1280px]:grid-cols-[220px_minmax(0,1fr)_clamp(480px,39vw,600px)]",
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
              companyHref={(slug) => linkTo(`${BOARD_PATHS.company}/${slug}`)}
              companiesHref={linkTo(BOARD_PATHS.companies)}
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

      <JobSheet job={openJob} onClose={() => openOne(null)}>
        {panel}
      </JobSheet>
      <Tour
        board={{
          ready: data !== null,
          jobs: home.jobs,
          openJob,
          setQ: (q) => home.draft({ q }),
          setWhere: (where) => home.draft({ where }),
          setSample: home.setSample,
          reset: () => home.setQuery(EMPTY_QUERY),
          closePanel: () => openOne(null),
        }}
      />
    </div>
  );
}
