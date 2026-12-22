"use client";

import { useCallback, useEffect, useRef, type ReactNode, type RefObject } from "react";
import { FREE_JOB_MATCHES } from "@/config/plans";
import { ROUTES } from "@/components/site/routes";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import { CLEAR_FILTERS } from "../search/filter-chips";
import { BellIcon, BookmarkIcon, LockIcon } from "../ui/icons";
import { JobRow } from "../job/job-row";
import { OttoNote } from "./otto-note";
import { PageLock } from "../search/page-lock";
import { Pages } from "../search/pages";
import { openProSheet } from "../pro/pro-sheet";
import { RollingNumber } from "./rolling-number";
import { CloseIcon } from "../ui/sheet";
import { BOARD_PATHS, useBoardHref } from "../ui/links";
import type { BoardJob, BoardResponse } from "../data/types";
import { btn, LIST_CARD, CHIP, EmptyState } from "../ui/ui";
import { useFlip } from "./use-flip";
import type { Home } from "./use-home";
import { useSavedCount } from "../job/use-saved";
import { ListWaiting } from "../ui/waiting";
import { useBoardWords } from "../ui/words";

const NOTE = "border-b border-rule px-5 py-2 text-[12.5px] text-soft max-sm:px-(--edge)";
const TOOL =
  "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full border border-neutral-200 bg-white px-3 text-[13px] leading-none font-medium whitespace-nowrap hover:border-[#cfd3da] aria-pressed:border-neutral-950 aria-pressed:bg-neutral-950 aria-pressed:text-white aria-pressed:[--fill:1] max-sm:size-11 max-sm:justify-center max-sm:gap-0 max-sm:p-0 max-sm:text-[0] max-sm:[&_svg]:size-4.5";

// "Best fit" without a resume: a small note asking for one, never made-up scores.
function FitAsk({ onClose, signedIn }: { onClose: () => void; signedIn: boolean }) {
  const linkTo = useBoardHref();
  const { t, rich } = useBoardWords();
  const { addResume } = useMessages("boardFrame").nav;
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    box.current?.querySelector("a")?.focus();
    const away = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!box.current?.contains(target) && target.id !== "board-fit") onClose();
    };
    const esc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      e.preventDefault();
      onClose();
      document.getElementById("board-fit")?.focus();
    };
    document.addEventListener("mousedown", away);
    document.addEventListener("keydown", esc);
    return () => {
      document.removeEventListener("mousedown", away);
      document.removeEventListener("keydown", esc);
    };
  }, [onClose]);
  return (
    <div
      ref={box}
      id="board-fit-ask"
      role="dialog"
      aria-label={t.jobs.askLabel}
      className="absolute top-[calc(100%_+_8px)] right-0 z-20 w-72 animate-[board-menu-in_0.16s_ease-out] rounded-[14px] bg-white p-4 text-[14px] leading-[1.45] text-neutral-600 shadow-[0_0_0_1px_var(--color-neutral-200),0_16px_40px_-12px_rgb(0_0_0/0.18)] [&_b]:mb-1 [&_b]:block [&_b]:font-semibold [&_b]:text-neutral-950"
    >
      <p>{rich(t.jobs.ask)}</p>
      <a
        className={btn("ink", "md", "mt-3")}
        href={signedIn ? ROUTES.dashboard : linkTo(BOARD_PATHS.signIn, { next: ROUTES.dashboard })}
      >
        {addResume}
      </a>
    </div>
  );
}

// Under Free's matches of the day: how many more jobs match, and Pro.
function MoreMatches({ more, shown }: { more: number; shown: number }) {
  const { t, count } = useBoardWords();
  const { getPro } = useMessages("boardFrame").nav;
  if (more === 0 && shown > 0) return null;
  const line = count(t.jobs.more, more);
  return (
    <div className="flex items-center gap-3 border-b border-rule bg-[#f7f8fc] px-5 py-3.5 max-sm:px-3 max-sm:py-3.5 [&_svg]:flex-none">
      <LockIcon />
      <p className="mr-auto text-[14.5px] font-medium">{more === 0 ? t.jobs.moreNone : line}</p>
      {more > 0 ? (
        <button
          type="button"
          className={btn("ink", "md", "max-sm:h-11")}
          onClick={() => openProSheet(fmt(t.jobs.morePro, { line }))}
        >
          {getPro}
        </button>
      ) : null}
    </div>
  );
}

// Few results: jobs in nearby roles when the query reads as a role (related), else one honest line.
function FewJobs({
  data,
  q,
  fitOf,
  openId,
  compact,
  onOpen,
  onAlert,
  companyHref,
}: {
  data: BoardResponse;
  q: string;
  fitOf: (job: BoardJob) => number | null;
  openId: string | null;
  compact: boolean;
  onOpen: (id: string) => void;
  onAlert: (() => void) | null;
  companyHref: (slug: string) => string;
}) {
  const { t: words, rich, countRich } = useBoardWords();
  const t = words.jobs;
  if (data.page !== 1 || data.total >= 10) return null;
  const related = data.related;
  if (related && related.jobs.length > 0) {
    const role = related.role?.toLowerCase();
    const near = !q
      ? t.nearPlain
      : data.total === 0
        ? role
          ? t.nearNoneRole
          : t.nearNone
        : role
          ? t.nearFewRole
          : t.nearFew;
    return (
      <div className="border-t border-neutral-200">
        <p className="px-4.5 pt-3.5 pb-1.5 text-[14px] text-neutral-600 [&_b]:text-neutral-950">
          {rich(near, { title: q, role: role ?? "" })}
        </p>
        {related.jobs.map((job) => (
          <JobRow
            key={job.id}
            job={job}
            fit={fitOf(job)}
            selected={job.id === openId}
            compact={compact}
            onOpen={onOpen}
            companyHref={job.companySlug ? companyHref(job.companySlug) : undefined}
          />
        ))}
      </div>
    );
  }
  if (data.total === 0) return null;
  return (
    <p className="border-t border-neutral-200 px-4.5 py-4 text-[14px] text-neutral-600">
      {onAlert
        ? countRich(t.fewAlert, data.total, {
            link: (text) => (
              <button
                className="cursor-pointer text-pen-600 underline underline-offset-2"
                type="button"
                onClick={onAlert}
              >
                {text}
              </button>
            ),
          })
        : countRich(t.few, data.total)}
    </p>
  );
}

// The count, or which list this is, and beside it: alerts, saved jobs and the sort.
function Toolbar({ home }: { home: Home }) {
  const { t: words, n, count, countRich } = useBoardWords();
  const t = words.jobs;
  const { viewer, saved, best, fit } = home;
  const savedCount = useSavedCount();
  const { setAsk } = fit;
  const closeAsk = useCallback(() => setAsk(false), [setAsk]);
  const named = !!saved.jobs || best.list;
  const sorts = [
    ["new", t.newest],
    ["pay", t.bestPay],
    ["fit", t.bestFit],
  ] as const;
  return (
    <div
      className={cn(
        "flex min-h-15 flex-wrap items-center gap-x-3 gap-y-2 border-b border-rule py-3 pr-4 pl-5 text-neutral-600 max-sm:min-h-0 max-sm:justify-between max-sm:gap-2 max-sm:px-(--edge) max-sm:py-2.5 [&_b]:font-semibold [&_b]:text-neutral-950 [&_b]:tabular-nums",
        !named && "max-sm:flex-nowrap",
      )}
    >
      <span
        className={cn(
          "mr-auto text-[13.5px] whitespace-nowrap",
          named ? "max-sm:w-full max-sm:text-[14.5px]" : "max-sm:hidden",
        )}
      >
        {saved.jobs ? (
          countRich(t.savedCount, saved.jobs.length)
        ) : best.list ? (
          <b>{viewer.pro ? t.best : t.bestToday}</b>
        ) : (
          <>
            <b>
              <RollingNumber value={home.total} />
            </b>{" "}
            {count(t.count, home.total)}
          </>
        )}
      </span>
      {viewer.user ? (
        <div className="flex gap-1.5 max-sm:order-2">
          <button className={TOOL} type="button" onClick={home.alert.show}>
            <BellIcon />
            {t.alert}
          </button>
          {viewer.pro ? (
            <button
              className={TOOL}
              type="button"
              aria-pressed={!!saved.jobs}
              onClick={saved.toggle}
            >
              <BookmarkIcon />
              {savedCount ? fmt(t.savedN, { count: n(savedCount) }) : t.saved}
            </button>
          ) : (
            <button className={TOOL} type="button" onClick={() => openProSheet(t.savePro)}>
              <BookmarkIcon />
              {t.saved}
              <span className="inline-flex text-soft max-sm:hidden">
                <LockIcon />
              </span>
            </button>
          )}
        </div>
      ) : null}
      <div className="relative">
        <div
          className="flex gap-1 rounded-full bg-[#eef0f7] p-0.75"
          role="group"
          aria-label={t.sort}
        >
          {sorts.map(([mode, label]) => {
            const asks = mode === "fit" && !home.sample;
            return (
              <button
                key={mode}
                id={mode === "fit" ? "board-fit" : undefined}
                className="h-7.5 cursor-pointer rounded-full px-3 text-[13px] whitespace-nowrap hover:text-neutral-950 aria-pressed:bg-white aria-pressed:font-semibold aria-pressed:text-neutral-950 aria-pressed:shadow-edge max-sm:h-9.5"
                type="button"
                aria-pressed={home.sortNow === mode}
                aria-expanded={asks ? fit.ask : undefined}
                aria-controls={asks && fit.ask ? "board-fit-ask" : undefined}
                onClick={() => home.sortBy(mode)}
              >
                {label}
              </button>
            );
          })}
        </div>
        {fit.ask ? <FitAsk onClose={closeAsk} signedIn={!!viewer.user} /> : null}
      </div>
    </div>
  );
}

// The filters in use, as pills to press or chips to remove.
function Pills({ home }: { home: Home }) {
  const { t: words, n } = useBoardWords();
  const { pills, chips, otherChips, search } = home;
  // A wide screen has the side filters, so it shows this row only when something is on.
  const on = chips.length > 0 || pills.some((pill) => pill.on);
  return (
    <div
      className={cn(
        "flex [scrollbar-width:none] items-center gap-1.5 overflow-x-auto overscroll-x-contain border-b border-rule px-5 py-2.5 max-sm:px-4 [&::-webkit-scrollbar]:hidden",
        !on && "wide:hidden",
      )}
      role="group"
      aria-label={words.jobs.quickFilters}
    >
      {pills.map((pill) => (
        <button
          key={pill.label}
          type="button"
          className={cn(
            "inline-flex h-8 flex-none cursor-pointer items-center gap-1.5 rounded-full px-3 text-[13.5px] font-medium whitespace-nowrap max-sm:h-10 max-sm:text-[14px]",
            pill.on
              ? "bg-neutral-950 text-white max-sm:-order-2"
              : "bg-white shadow-[inset_0_0_0_1px_#d4d4d4] hover:shadow-[inset_0_0_0_1px_#9a9a9a] wide:hidden",
          )}
          aria-pressed={pill.on}
          onClick={() => void search(pill.patch)}
        >
          {pill.label}
          <span
            className={cn(
              "font-normal tabular-nums",
              pill.on ? "text-neutral-300" : "text-neutral-600",
            )}
          >
            {n(pill.count)}
          </span>
        </button>
      ))}
      {otherChips.map((chip) => (
        <button
          key={chip.key}
          type="button"
          className={cn(
            CHIP,
            "h-8 flex-none text-[13.5px] max-sm:-order-2 max-sm:h-10 max-sm:text-[14px]",
          )}
          aria-label={fmt(words.jobs.removeFilter, { filter: chip.label })}
          onClick={() => void search(chip.patch)}
        >
          {chip.label}
          <CloseIcon />
        </button>
      ))}
      {chips.length ? (
        <button
          type="button"
          className="sticky right-0 flex-none cursor-pointer bg-white pr-3 pl-2 text-[13.5px] text-neutral-600 underline decoration-[#c9c9c9] underline-offset-3 hover:text-neutral-950 max-sm:static max-sm:-order-1 max-sm:h-10 max-sm:px-1.5"
          onClick={() => void search(CLEAR_FILTERS)}
        >
          {words.clearAll}
        </button>
      ) : null}
    </div>
  );
}

function Again({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className={btn("light", "md", "mt-3 max-sm:h-11")} onClick={onClick}>
      {children}
    </button>
  );
}

// The list of jobs: its toolbar, the filters in use, the rows, and what to say when there are few or none.
export function JobList({ home, list }: { home: Home; list: RefObject<HTMLDivElement | null> }) {
  const linkTo = useBoardHref();
  const words = useBoardWords();
  const { n, rich } = words;
  const t = words.t.jobs;
  const { state, best, saved, fit, open, jobs, chips, searched, viewer, waiting, search } = home;
  const { data, openId } = state;
  const compact = !!open.openJob && !home.narrow;
  const companyHref = (slug: string) => linkTo(`${BOARD_PATHS.company}/${slug}`);
  // The search's own list, not saved jobs or the best matches.
  const plain = !saved.jobs && !best.list;
  const ranked = best.data?.search;
  const empty =
    data &&
    (best.search ? best.data && !best.loading : !best.on) &&
    !state.failed &&
    jobs.length === 0 &&
    (!data.related || saved.jobs);
  const placeholders =
    waiting || (!data && state.loading) || (best.on && best.loading && !best.data);
  useFlip(list, `${jobs.map((j) => j.id).join(",")}|${open.openJob ? 1 : 0}`);

  return (
    <section id="board-list" aria-label={t.label} className={LIST_CARD}>
      <Toolbar home={home} />
      {best.on && !saved.jobs ? (
        <p className={NOTE}>
          {!viewer.pro
            ? fmt(t.fitFree, { count: n(FREE_JOB_MATCHES) })
            : ranked && ranked.total > ranked.ranked
              ? fmt(t.fitRanked, { count: n(ranked.ranked) })
              : best.search
                ? t.fitSearch
                : t.fitAll}
        </p>
      ) : null}
      {(home.pills.length || chips.length) && plain ? <Pills home={home} /> : null}
      {/* A narrow screen has no right column, so the one step that matters most to a new member comes here. */}
      {viewer.user && fit.mine.hasResume === false && !saved.jobs && !home.sample ? (
        <div className="mb-3 max-sm:mx-3 max-sm:mt-3 max-sm:mb-1 wide:hidden">
          <OttoNote pending={false} signedIn hasResume={false} byFit={false} newToday={0} />
        </div>
      ) : null}
      {state.instead && plain && !state.loading ? (
        <p className={NOTE} role="status">
          {rich(
            t.instead,
            { shown: searched, asked: state.instead },
            {
              link: (text) => (
                <button
                  type="button"
                  className="cursor-pointer px-2 text-[14px] text-neutral-600 underline decoration-[#c9c9c9] underline-offset-3 hover:text-neutral-950"
                  onClick={home.searchExactly}
                >
                  {text}
                </button>
              ),
            },
          )}
        </p>
      ) : null}
      {/* The site's "Skip to content" link lands here, past the filters. */}
      <div ref={list} id="main" tabIndex={-1} onKeyDown={open.onListKey}>
        {home.locked && !placeholders ? (
          <PageLock
            door={home.locked}
            jobs={jobs}
            total={home.total}
            signedIn={!!viewer.user}
            compact={compact}
          />
        ) : null}
        {(waiting || home.locked ? [] : jobs).map((job) => (
          <JobRow
            key={job.id}
            job={job}
            fit={fit.of(job)}
            selected={job.id === openId}
            seen={open.seen.has(job.id)}
            compact={compact}
            onOpen={open.openOne}
            companyHref={job.companySlug ? companyHref(job.companySlug) : undefined}
          />
        ))}
      </div>
      {!saved.jobs && best.data?.locked && !best.loading ? (
        <MoreMatches more={best.data.more} shown={jobs.length} />
      ) : null}
      {placeholders ? <ListWaiting label={t.loading} /> : null}
      {best.on && best.failed ? (
        <EmptyState title={t.matchesFailed} alert>
          <span>{words.t.checkConnection}</span>
          <Again onClick={() => best.load(1)}>{words.t.tryAgain}</Again>
        </EmptyState>
      ) : null}
      {state.failed && !state.loading ? (
        <EmptyState title={t.failed} alert>
          <span>{words.t.checkConnection}</span>
          <Again onClick={() => void home.setQuery({})}>{words.t.tryAgain}</Again>
        </EmptyState>
      ) : null}
      {empty ? (
        <EmptyState title={saved.jobs ? t.noSaved : t.none}>
          <span>{saved.jobs ? t.noSavedNote : chips.length ? t.noneFilters : t.noneWords}</span>
          {chips.length && !saved.jobs ? (
            <Again onClick={() => void search(CLEAR_FILTERS)}>{words.t.clearFilters}</Again>
          ) : null}
        </EmptyState>
      ) : null}
      {data && plain ? (
        <FewJobs
          data={data}
          q={searched}
          fitOf={fit.of}
          openId={openId}
          compact={compact}
          onOpen={open.openOne}
          onAlert={home.alert.show}
          companyHref={companyHref}
        />
      ) : null}
      {home.alert.line ? (
        <div className="flex items-center gap-2.5 border-t border-rule bg-[#f7f8fc] py-2 pr-3 pl-5 text-[14px] text-neutral-600 max-sm:flex-wrap max-sm:gap-y-1.5 max-sm:pt-2.5 max-sm:pr-2 max-sm:pb-3 max-sm:pl-4 [&_b]:font-semibold [&_b]:text-neutral-950">
          <BellIcon />
          <span className="mr-auto max-sm:order-1 max-sm:flex-[1_1_200px]">
            {rich(t.byEmail, { title: searched })}
          </span>
          <button
            type="button"
            className={btn("light", "xs", "max-sm:order-3 max-sm:ml-6.25 max-sm:h-11")}
            onClick={home.alert.show}
          >
            {t.createAlert}
          </button>
          <button
            type="button"
            className="grid size-7.5 flex-none cursor-pointer place-items-center rounded-lg text-soft hover:bg-[#eef0f7] hover:text-neutral-950 max-sm:order-2 max-sm:size-11"
            aria-label={t.hide}
            onClick={home.alert.hideLine}
          >
            <CloseIcon />
          </button>
        </div>
      ) : null}
      {home.pageCount > 1 ? (
        <Pages page={home.pageNow} pages={home.pageCount} onTurn={home.turn} />
      ) : null}
    </section>
  );
}
