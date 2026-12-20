"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { FREE_JOB_MATCHES } from "@/config/plans";
import { ROUTES } from "@/components/site/routes";
import { useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/fmt";
import { cn } from "@/lib/utils";
import s from "./board.module.css";
import { Drawing } from "./drawing";
import { QUICK } from "./quick";
import g from "./pages.module.css";
import { ApplyWindow } from "./apply-window";
import { Browse } from "./browse";
import { CLEAR_FILTERS, FilterSide, filterChips, filterPills, NOT_PILLS } from "./filters";
import { alertReturn } from "./alert-choice";
import { BellIcon, JobAlert } from "./job-alert";
import { JobPanel, type PanelTab } from "./job-panel";
import { JobSheet } from "./job-sheet";
import { BookmarkIcon, JobRow, LockIcon } from "./job-row";
import { OttoDirector, START_TOUR } from "./otto-director";
import { Pages } from "./pages";
import { openProSheet } from "./pro-sheet";
import { OttoNote } from "./otto-note";
import { Rail } from "./rail";
import { BOARD_PATHS, SiteNav, useBoardHref } from "./site-nav";
import { RollingNumber } from "./rolling-number";
import { sampleFit } from "./sample-resume";
import { tourJob } from "./tour-job";
import type { DirectorBoard } from "./tour-script";
import {
  EMPTY_QUERY,
  queryParams,
  type BoardJob,
  type BoardQuery,
  type BoardResponse,
} from "./types";
import { fitOrder, useBoard } from "./use-board";
import { CloseIcon, Sheet, useNarrow } from "./sheet";
import { useFlip } from "./use-flip";
import { useViewer } from "./use-viewer";
import { useBest, useFit } from "./use-fit";
import { ListWaiting, useSlow } from "./waiting";
import { useBoardWords, type BoardWords } from "./words";
import { api } from "@/lib/api/client";
import type { StartupLinks } from "@/lib/board/startup-links";
import type { SavedJob } from "@/lib/job-feed/types";

// A saved job in the board's row shape.
const savedRow = (job: SavedJob): BoardJob => ({
  id: job.id,
  title: job.title,
  company: job.company,
  companySlug: null,
  logo: null,
  place: job.location,
  country: null,
  workplace: job.remote ? "remote" : null,
  level: job.seniority,
  type: job.employmentType,
  pay: null,
  postedAt: new Date(job.postedAt).toISOString(),
  skills: job.keywords,
  isNew: false,
  visa: false,
});

const cap = (text: string) => text.charAt(0).toLocaleUpperCase() + text.slice(1);

// The heading for a search: "Nurse jobs in Berlin", "Remote jobs", or plain "Jobs" when only filters are on.
function searchTitle(t: BoardWords["t"]["jobs"]["found"], q: string, where: string): string {
  const remote = /^remote$/i.test(where);
  const place = remote ? "" : cap(where);
  const title = cap(q);
  if (q && place) return fmt(t.titlePlace, { title, place });
  if (q) return fmt(remote ? t.titleRemote : t.title, { title });
  if (remote) return t.remote;
  return place ? fmt(t.place, { place }) : t.all;
}

function setJobInUrl(id: string | null, mode: "push" | "replace") {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set("job", id);
  else url.searchParams.delete("job");
  if (mode === "push") window.history.pushState(null, "", url);
  else window.history.replaceState(null, "", url);
}

// Not part of the search, so they stay in the address when it changes.
const KEPT_PARAMS = ["fixture", "tour", "job", "look", "pro", "saved"];

// The search and its filters, written into the address: a company page and Back, a reload or a shared link keep them.
function setSearchInUrl(query: BoardQuery) {
  const url = new URL(window.location.href);
  const next = new URLSearchParams(queryParams({ ...query, job: undefined }));
  for (const key of KEPT_PARAMS) {
    const value = url.searchParams.get(key);
    if (value !== null) next.set(key, value);
  }
  url.search = next.toString();
  if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
}

// Where the list was when the person left the page; used once, when Back or a reload brings them here again.
const SPOT_KEY = "board-spot";
const cameBack = () => {
  const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  return entry?.type === "back_forward" || entry?.type === "reload";
};

async function loadJob(id: string, fixture: boolean): Promise<BoardJob | null> {
  try {
    if (fixture && process.env.NODE_ENV !== "production") {
      const { devBoard } = await import("./dev-fixture");
      return devBoard(EMPTY_QUERY).jobs.find((j) => j.id === id) ?? null;
    }
    const res = await fetch(`/api/board/${encodeURIComponent(id)}`);
    if (!res.ok) return null;
    return ((await res.json()) as { job: BoardJob }).job;
  } catch {
    return null;
  }
}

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
      className={s.fitAsk}
    >
      <p>{rich(t.jobs.ask)}</p>
      <a
        className={cn(s.btn, s.fern, s.small)}
        href={
          signedIn
            ? ROUTES.dashboard
            : linkTo(BOARD_PATHS.signIn, false, { next: ROUTES.dashboard })
        }
      >
        {addResume}
      </a>
    </div>
  );
}

const STAGES = ["saved", "applied", "interview", "offer"] as const;

function Tracker({ job }: { job: BoardJob }) {
  const t = useBoardWords().t.jobs;
  const counts = [3, 11, 2, 0];
  return (
    <div id="board-tracker" className={cn(s.card, s.tracker)}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline" }}>
        <b>{t.myApplications}</b>
        <span className={s.age}>{t.sample}</span>
      </div>
      <div className={s.cols}>
        {STAGES.map((stage, i) => (
          <div key={stage} className={s.col}>
            <header>
              {t.stages[stage]}
              <span>
                {i === 1 ? <RollingNumber value={12} from={11} duration={700} /> : counts[i]}
              </span>
            </header>
            {i === 1 ? (
              <div className={cn(s.mini, s.drop)}>
                <b>{job.company}</b>
                {job.title}
              </div>
            ) : null}
            {Array.from({ length: Math.min(counts[i]!, 2) }, (_, k) => (
              <div key={k} className={s.ghost} />
            ))}
          </div>
        ))}
      </div>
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
    <div className={s.moreLocked}>
      <LockIcon />
      <p>{more === 0 ? t.jobs.moreNone : line}</p>
      {more > 0 ? (
        <button
          type="button"
          className={cn(s.btn, s.fern, s.small)}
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
      <div className={s.near}>
        <p className={s.nearH}>{rich(near, { title: q, role: role ?? "" })}</p>
        {related.jobs.map((job) => (
          <JobRow
            key={job.id}
            job={job}
            fit={fitOf(job)}
            selected={job.id === openId}
            compact={compact}
            onOpen={() => onOpen(job.id)}
            companyHref={job.companySlug ? companyHref(job.companySlug) : undefined}
          />
        ))}
      </div>
    );
  }
  if (data.total === 0) return null;
  return (
    <p className={s.nearLine}>
      {onAlert
        ? countRich(t.fewAlert, data.total, {
            link: (text) => (
              <button type="button" onClick={onAlert}>
                {text}
              </button>
            ),
          })
        : countRich(t.few, data.total)}
    </p>
  );
}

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
  const {
    state,
    setQuery,
    setExact,
    draft,
    open,
    useSample: setSample,
  } = useBoard(initial, fixture, undefined, { correct: true, address: true });
  const [tab, setTab] = useState<PanelTab>("job");
  const [playing, setPlaying] = useState(false);
  const [tracking, setTracking] = useState<BoardJob | null>(null);
  const [applying, setApplying] = useState(false);
  const linkTo = useBoardHref();
  const words = useBoardWords();
  const { n, count, rich, countRich } = words;
  const t = words.t.jobs;
  const viewer = useViewer();
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertBack, setAlertBack] = useState(false);
  const [alertNo, setAlertNo] = useState("");
  const [savedJobs, setSavedJobs] = useState<BoardJob[] | null>(null);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [fitAsk, setFitAsk] = useState(false);
  // "Best fit" with the person's own resume: the page's jobs, closest first.
  const [fitSort, setFitSort] = useState(false);
  const [urlJob, setUrlJob] = useState<BoardJob | null>(null);
  const narrow = useNarrow();

  const loadSaved = useCallback(
    () =>
      api.savedJobs().then(
        (r) => setSavedJobs(r.jobs.map(savedRow)),
        () => setSavedJobs([]),
      ),
    [],
  );
  const showSaved = () => {
    if (!savedJobs) return void loadSaved();
    setSavedJobs(null);
  };
  // The nav's Saved link on the other pages opens the board with ?saved=1.
  const isPro = viewer.pro;
  // Back from signing in to set an alert: ?alert=1 opens it.
  const userId = viewer.user?.id;
  useEffect(() => {
    if (!userId) return;
    const url = new URL(window.location.href);
    if (!url.searchParams.has("alert")) return;
    url.searchParams.delete("alert");
    window.history.replaceState(window.history.state, "", url);
    const timer = window.setTimeout(() => {
      setAlertBack(true);
      setAlertOpen(true);
    });
    return () => window.clearTimeout(timer);
  }, [userId]);
  useEffect(() => {
    if (!isPro) return;
    const url = new URL(window.location.href);
    if (!url.searchParams.has("saved")) return;
    url.searchParams.delete("saved");
    window.history.replaceState(window.history.state, "", url);
    void loadSaved();
  }, [isPro, loadSaved]);

  // "/" jumps to the search box, as on most boards.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key !== "/" || /INPUT|TEXTAREA/.test(target.tagName) || target.isContentEditable)
        return;
      event.preventDefault();
      document.getElementById("board-q")?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const list = useRef<HTMLDivElement>(null);
  const { query, data, sample, openId, applied } = state;
  const pageIds = useMemo(() => (data?.jobs ?? []).map((j) => j.id), [data]);
  const fit = useFit(pageIds, !!viewer.user && !fixture && !sample);
  const { pro } = viewer;
  const byFit = fitSort && fit.hasResume === true && !sample;
  const best = useBest();

  const searching =
    !!applied.q.trim() || !!applied.where.trim() || filterChips(applied, words).length > 0;
  // Free's matches of the day, or on Pro every open job or the whole search. The last keeps the search's own pills
  // and count around the list.
  const bestOn = byFit;
  // The last search's jobs stay only for a moment: past it, placeholders say the next ones are coming.
  const waiting = useSlow(bestOn ? best.loading : state.loading && !savedJobs);
  const bestSearch = bestOn && pro && searching;
  const bestList = bestOn && !bestSearch;
  const bestData = bestOn ? best.data : null;

  const jobs = useMemo(() => {
    if (savedJobs) return savedJobs;
    if (bestOn) return bestData?.jobs ?? [];
    const all = data?.jobs ?? [];
    return sample ? fitOrder(all) : all;
  }, [data, sample, savedJobs, bestOn, bestData]);
  const realFit = (id: string) =>
    bestData?.fits.find((f) => f.id === id) ?? fit.fits.get(id) ?? null;
  const fitOf = (job: BoardJob) => (sample ? sampleFit(job) : (realFit(job.id)?.score ?? null));
  const listed =
    jobs.find((j) => j.id === openId) ?? data?.related?.jobs.find((j) => j.id === openId) ?? null;
  const openJob = listed ?? (urlJob && urlJob.id === openId ? urlJob : null);

  // Opening or closing a job makes the rows shorter or taller: the row the person is on stays where it was.
  const anchor = useRef<{ id: string; top: number } | null>(null);
  const keepRow = (id: string | null) => {
    const el = id ? list.current?.querySelector(`[data-job="${id}"]`) : null;
    anchor.current = el && id ? { id, top: el.getBoundingClientRect().top } : null;
  };
  const shownId = openJob?.id;
  useLayoutEffect(() => {
    const was = anchor.current;
    anchor.current = null;
    const el = was && list.current?.querySelector(`[data-job="${was.id}"]`);
    if (was && el)
      window.scrollBy({ top: el.getBoundingClientRect().top - was.top, behavior: "instant" });
  }, [shownId]);

  useFlip(list, `${jobs.map((j) => j.id).join(",")}|${openJob ? 1 : 0}`);

  // The open job lives in the address (?job=): opening one from the list adds a history step, so Back closes it;
  // moving to another job replaces that step.
  const openRef = useRef<string | null>(null);
  const pushed = useRef(false);
  useEffect(() => {
    openRef.current = openId;
  }, [openId]);

  // Jobs opened in this visit, dimmed in the list so it's easy to see where you were.
  const [seen, setSeen] = useState<ReadonlySet<string>>(new Set());
  const appliedRef = useRef(applied);
  useEffect(() => {
    appliedRef.current = applied;
    setSearchInUrl(applied);
  }, [applied]);

  // Back from a company page or a post lands on the same spot, once the jobs are in.
  const loaded = data !== null;
  useEffect(() => {
    const leave = () =>
      window.sessionStorage.setItem(
        SPOT_KEY,
        JSON.stringify({ at: window.location.href, y: window.scrollY }),
      );
    window.addEventListener("pagehide", leave);
    // The browser's own restore would move the list again when Back closes a job.
    const before = window.history.scrollRestoration;
    window.history.scrollRestoration = "manual";
    return () => {
      window.removeEventListener("pagehide", leave);
      window.history.scrollRestoration = before;
    };
  }, []);
  useEffect(() => {
    if (!loaded) return;
    const raw = window.sessionStorage.getItem(SPOT_KEY);
    window.sessionStorage.removeItem(SPOT_KEY);
    if (!raw || !cameBack()) return;
    const spot = JSON.parse(raw) as { at: string; y: number };
    if (spot.at === window.location.href) window.scrollTo({ top: spot.y, behavior: "instant" });
  }, [loaded]);

  const openOne = useCallback(
    (id: string | null) => {
      setTab("job");
      setPlaying(false);
      const was = openRef.current;
      keepRow(id ?? was);
      openRef.current = id;
      open(id);
      if (id) setSeen((ids) => (ids.has(id) ? ids : new Set(ids).add(id)));
      if (id === was) return;
      if (id && !was) {
        setJobInUrl(id, "push");
        pushed.current = true;
      } else if (id) setJobInUrl(id, "replace");
      else if (pushed.current) {
        pushed.current = false;
        window.history.back();
      } else setJobInUrl(null, "replace");
    },
    [open],
  );

  // A similar job may not be in the list, so the job itself comes along.
  const openOther = (job: BoardJob) => {
    setUrlJob(job);
    openOne(job.id);
  };

  // Opened from a link with ?job=, and Back or Forward through opened jobs.
  useEffect(() => {
    const fromUrl = () => new URLSearchParams(window.location.search).get("job");
    const first = fromUrl();
    if (first) {
      openRef.current = first;
      open(first);
    }
    const onPop = () => {
      const id = fromUrl();
      pushed.current = !!id;
      keepRow(id ?? openRef.current);
      openRef.current = id;
      setTab("job");
      open(id);
      setSearchInUrl(appliedRef.current);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [open]);

  // A job from the address that is not on this page of results is fetched on its own.
  useEffect(() => {
    if (!openId || listed || urlJob?.id === openId) return;
    let live = true;
    void loadJob(openId, fixture).then((job) => {
      if (!live) return;
      if (job) setUrlJob(job);
      else if (openRef.current === openId) openOne(null);
    });
    return () => {
      live = false;
    };
  }, [openId, listed, urlJob, fixture, openOne]);

  const director: DirectorBoard = {
    ready: data !== null,
    setQ: (q) => draft({ q }),
    setWhere: (where) => draft({ where }),
    reset: () => setQuery(EMPTY_QUERY),
    setSample,
    pickJob: () => tourJob(jobs)?.id ?? null,
    setPlaying,
    closePanel: () => openOne(null),
    setApplying,
    track: async () => {
      if (!openJob) return;
      setTracking(openJob);
      await new Promise((r) => setTimeout(r, 2800));
      setTracking(null);
    },
  };

  const sortBy = (mode: "new" | "pay" | "fit") => {
    if (mode === "fit") {
      // Fit needs a resume: the person's own (fit.hasResume), or the tour's sample (setSample); else a click asks.
      if (sample) return;
      if (fit.hasResume) {
        setFitAsk(false);
        setSavedJobs(null);
        setFitSort(true);
        void best.load(1, applied);
      } else setFitAsk((on) => !on);
      return;
    }
    best.clear();
    setFitAsk(false);
    setFitSort(false);
    setSample(false);
    if (query.sort !== mode) void setQuery({ sort: mode });
  };
  const sortNow = sample || byFit ? "fit" : query.sort;
  const closeFitAsk = useCallback(() => setFitAsk(false), []);

  // A new search or filter shows its own jobs: by fit still on Pro, newest first again when Free's day was on.
  const search = (patch: Partial<BoardQuery>) => {
    setSavedJobs(null);
    if (bestOn && pro) void best.load(1, { ...query, ...patch });
    else if (bestOn) {
      setFitSort(false);
      best.clear();
    }
    return setQuery(patch);
  };
  const toTop = () => {
    const top = document.getElementById("board-list")?.getBoundingClientRect().top ?? 0;
    if (top < 0) window.scrollBy({ top: top - 88, behavior: "instant" });
  };
  const turn = (page: number) => {
    openOne(null);
    toTop();
    if (bestOn) void best.load(page, applied);
    else void setQuery({ page });
  };
  const pageNow = bestOn ? (bestData?.page ?? 1) : (data?.page ?? 1);
  const pageCount = savedJobs ? 1 : bestOn ? (bestData?.pages ?? 1) : (data?.pages ?? 1);

  // Up and Down move between jobs (and swap the open one), Enter opens, Escape goes back to the list.
  const onListKey = (event: React.KeyboardEvent) => {
    if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
    const rows = [...(list.current?.querySelectorAll<HTMLElement>("[data-job]") ?? [])];
    const at = rows.findIndex((row) => row.contains(document.activeElement));
    const next = rows[at + (event.key === "ArrowDown" ? 1 : -1)];
    if (at < 0 || !next) return;
    event.preventDefault();
    next.querySelector<HTMLElement>("h3 button")?.focus({ preventScroll: true });
    next.scrollIntoView({ block: "nearest" });
    if (openJob && !narrow) openOne(next.dataset.job!);
  };
  useEffect(() => {
    if (!openId || narrow) return;
    const onKey = (event: KeyboardEvent) => {
      // A sheet, the alert box or the tour on top closes first.
      if (
        event.key !== "Escape" ||
        event.defaultPrevented ||
        document.querySelector("dialog[open]")
      )
        return;
      const id = openRef.current;
      openOne(null);
      if (id)
        list.current
          ?.querySelector<HTMLElement>(`[data-job="${id}"] h3 button`)
          ?.focus({ preventScroll: true });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [openId, narrow, openOne]);

  const chips = filterChips(applied, words);
  // A pressed pill already shows its filter, so only the other filters get a removable chip.
  const pills = filterPills(applied, data?.facets ?? null, words);
  const otherChips = chips.filter((chip) => !NOT_PILLS.has(chip.key));
  const searched = applied.q.trim();
  const filtered = !!searched || !!applied.where.trim() || chips.length > 0;
  const total = data?.total ?? 0;
  const showAlertLine =
    !!viewer.user && !!searched && !savedJobs && !bestList && total >= 10 && alertNo !== searched;

  return (
    <div className={s.root}>
      <SiteNav active="jobs" fixture={fixture} />
      <JobAlert
        open={alertOpen}
        onClose={() => {
          setAlertOpen(false);
          setAlertBack(false);
        }}
        prefill={searched}
        countries={(data?.facets.country ?? []).map((c) => c.code)}
        signInHref={() =>
          linkTo(BOARD_PATHS.signIn, fixture, { next: alertReturn(window.location.href) })
        }
        arrived={alertBack}
        hasResume={fit.hasResume}
        emailsOn={emailsOn}
        fixture={fixture}
      />
      <main id="board-top" className={cn(s.wrap, s.wrapBoard)}>
        <section className={cn(s.hero, filtered ? s.heroFound : viewer.user && s.heroSlim)}>
          {filtered ? (
            <div className={cn(s.heroHead, s.found)}>
              <h1 className={s.foundH}>{searchTitle(t.found, searched, applied.where.trim())}</h1>
              <p className={s.foundN} aria-live="polite">
                {!data
                  ? words.t.search.searching
                  : data.newToday && data.newToday <= total
                    ? countRich(t.openNew, total, {}, { fresh: n(data.newToday) })
                    : countRich(t.open, total)}
              </p>
            </div>
          ) : viewer.user ? (
            <h1 className="sr-only">{t.label}</h1>
          ) : (
            <div className={cn(s.heroHead, g.sided)}>
              <h1 className={s.h1}>
                {t.h1}
                <span> {t.h1Sub}</span>
              </h1>
              <p className={s.lede}>
                {data ? rich(t.lede, { count: n(total) }) : t.ledeWait}{" "}
                {data ? <em>{fmt(t.newToday, { count: n(data.newToday) })}</em> : null}
              </p>
              <button
                type="button"
                className={s.tourLink}
                onClick={() => window.dispatchEvent(new Event(START_TOUR))}
              >
                {t.tour}
              </button>
              <Drawing
                name="jobs-left"
                width={480}
                height={498}
                className={cn(g.side, g.sideLeft)}
              />
              <Drawing
                name="jobs-right"
                width={480}
                height={550}
                className={cn(g.side, g.sideRight)}
              />
            </div>
          )}
          <div className={cn(s.dock, filtered && s.dockFound)}>
            <form
              id="board-search-form"
              role="search"
              className={s.search}
              onSubmit={(e) => {
                e.preventDefault();
                openOne(null);
                setFitAsk(false);
                void search({ q: query.q, where: query.where });
                (document.activeElement as HTMLElement | null)?.blur();
              }}
            >
              <label className={cn(s.field, s.what)}>
                <span className={s.fl}>{words.t.search.what}</span>
                <input
                  id="board-q"
                  name="q"
                  type="search"
                  enterKeyHint="search"
                  autoComplete="off"
                  value={query.q}
                  onChange={(e) => draft({ q: e.target.value })}
                  placeholder={words.t.search.whatHint}
                />
              </label>
              <span className={s.fdiv} aria-hidden />
              <label className={cn(s.field, s.where)}>
                <span className={s.fl}>{words.t.search.where}</span>
                <input
                  id="board-where"
                  name="where"
                  type="search"
                  enterKeyHint="search"
                  autoComplete="off"
                  value={query.where}
                  onChange={(e) => draft({ where: e.target.value })}
                  placeholder={words.t.search.whereHint}
                />
              </label>
              <button
                type="button"
                className={s.filtersBtn}
                aria-haspopup="dialog"
                aria-expanded={filtersOpen}
                onClick={() => setFiltersOpen(true)}
              >
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden>
                  <path
                    d="M2 4h12M4 8h8M6.5 12h3"
                    stroke="currentColor"
                    strokeWidth="1.6"
                    strokeLinecap="round"
                  />
                </svg>
                {words.t.filters.title}
                {chips.length ? <span className={s.onN}>{chips.length}</span> : null}
              </button>
              <button id="board-search" type="submit" className={s.go}>
                <svg width="17" height="17" viewBox="0 0 19 19" aria-hidden>
                  <circle cx="8" cy="8" r="6" fill="none" stroke="currentColor" strokeWidth="2" />
                  <path
                    d="M12.5 12.5L17 17"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                  />
                </svg>
                {words.t.search.submit}
              </button>
            </form>
            {filtered || viewer.user ? null : (
              <div className={s.quick}>
                <span>{words.t.search.popular}</span>
                {QUICK.map(([key, q]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => {
                      openOne(null);
                      void search({ q });
                    }}
                  >
                    {words.t.search.quick[key]}
                  </button>
                ))}
              </div>
            )}
          </div>
        </section>

        <div className={cn(s.board, openJob && s.open)}>
          <FilterSide
            query={query}
            facets={data?.facets ?? null}
            onChange={(patch) => void search(patch)}
          />
          <section id="board-list" aria-label={t.label} className={cn(s.card, s.list)}>
            <div className={s.listH}>
              <span className={cn(s.count, (savedJobs || bestList) && s.countKeep)}>
                {savedJobs ? (
                  countRich(t.savedCount, savedJobs.length)
                ) : bestList ? (
                  <b>{pro ? t.best : t.bestToday}</b>
                ) : (
                  <>
                    <b>
                      <RollingNumber value={data?.total ?? 0} />
                    </b>{" "}
                    {count(t.count, data?.total ?? 0)}
                  </>
                )}
              </span>
              {viewer.user ? (
                <div className={s.mine}>
                  <button type="button" onClick={() => setAlertOpen(true)}>
                    <BellIcon />
                    {t.alert}
                  </button>
                  {viewer.pro ? (
                    <button type="button" aria-pressed={!!savedJobs} onClick={showSaved}>
                      <BookmarkIcon />
                      {viewer.saved.size ? fmt(t.savedN, { count: n(viewer.saved.size) }) : t.saved}
                    </button>
                  ) : (
                    <button type="button" onClick={() => openProSheet(t.savePro)}>
                      <BookmarkIcon />
                      {t.saved}
                      <span className={s.smallLock}>
                        <LockIcon />
                      </span>
                    </button>
                  )}
                </div>
              ) : null}
              <div className={s.sortWrap}>
                <div className={s.sort} role="group" aria-label={t.sort}>
                  <button
                    type="button"
                    aria-pressed={sortNow === "new"}
                    onClick={() => sortBy("new")}
                  >
                    {t.newest}
                  </button>
                  <button
                    type="button"
                    aria-pressed={sortNow === "pay"}
                    onClick={() => sortBy("pay")}
                  >
                    {t.bestPay}
                  </button>
                  <button
                    id="board-fit"
                    type="button"
                    aria-pressed={sortNow === "fit"}
                    aria-expanded={sample ? undefined : fitAsk}
                    aria-controls={fitAsk ? "board-fit-ask" : undefined}
                    onClick={() => sortBy("fit")}
                  >
                    {t.bestFit}
                  </button>
                </div>
                {fitAsk ? <FitAsk onClose={closeFitAsk} signedIn={!!viewer.user} /> : null}
              </div>
            </div>
            {byFit && !savedJobs ? (
              <p className={s.fitNote}>
                {!pro
                  ? fmt(t.fitFree, { count: n(FREE_JOB_MATCHES) })
                  : bestData?.search && bestData.search.total > bestData.search.ranked
                    ? fmt(t.fitRanked, { count: n(bestData.search.ranked) })
                    : bestSearch
                      ? t.fitSearch
                      : t.fitAll}
              </p>
            ) : null}
            {(pills.length || chips.length) && !savedJobs && !bestList ? (
              <div className={s.chips} role="group" aria-label={t.quickFilters}>
                {pills.map((pill) => (
                  <button
                    key={pill.label}
                    type="button"
                    className={s.quickPill}
                    aria-pressed={pill.on}
                    onClick={() => void search(pill.patch)}
                  >
                    {pill.label}
                    <span>{n(pill.count)}</span>
                  </button>
                ))}
                {otherChips.map((chip) => (
                  <button
                    key={chip.key}
                    type="button"
                    className={s.chip}
                    aria-label={fmt(t.removeFilter, { filter: chip.label })}
                    onClick={() => void search(chip.patch)}
                  >
                    {chip.label}
                    <CloseIcon />
                  </button>
                ))}
                {chips.length ? (
                  <button
                    type="button"
                    className={s.clear}
                    onClick={() => void search(CLEAR_FILTERS)}
                  >
                    {words.t.clearAll}
                  </button>
                ) : null}
              </div>
            ) : null}
            {/* A narrow screen has no right column, so the one step that matters most to a new member comes here. */}
            {viewer.user && fit.hasResume === false && !savedJobs && !sample ? (
              <div className={s.noteTop}>
                <OttoNote pending={false} signedIn hasResume={false} byFit={false} newToday={0} />
              </div>
            ) : null}
            {state.instead && !savedJobs && !bestList && !state.loading ? (
              <p className={s.fitNote} role="status">
                {rich(
                  t.instead,
                  { shown: searched, asked: state.instead },
                  {
                    link: (text) => (
                      <button
                        type="button"
                        className={s.clear}
                        onClick={() => void setExact(state.instead ?? "")}
                      >
                        {text}
                      </button>
                    ),
                  },
                )}
              </p>
            ) : null}
            <div
              ref={list}
              // The site's "Skip to content" link lands here, past the filters.
              id="main"
              tabIndex={-1}
              onKeyDown={onListKey}
            >
              {(waiting ? [] : jobs).map((job) => (
                <JobRow
                  key={job.id}
                  job={job}
                  fit={fitOf(job)}
                  selected={job.id === openId}
                  seen={seen.has(job.id)}
                  compact={!!openJob && !narrow}
                  onOpen={() => openOne(job.id)}
                  companyHref={
                    job.companySlug
                      ? linkTo(`${BOARD_PATHS.company}/${job.companySlug}`, fixture)
                      : undefined
                  }
                />
              ))}
            </div>
            {!savedJobs && bestData?.locked && !best.loading ? (
              <MoreMatches more={bestData.more} shown={jobs.length} />
            ) : null}
            {bestOn && best.failed ? (
              <div className={s.empty} role="alert">
                <b>{t.matchesFailed}</b>
                <span>{words.t.checkConnection}</span>
                <button
                  type="button"
                  className={cn(s.btn, s.line, s.small)}
                  onClick={() => void best.load(1, applied)}
                >
                  {words.t.tryAgain}
                </button>
              </div>
            ) : null}
            {waiting || (!data && state.loading) || (bestOn && best.loading && !bestData) ? (
              <ListWaiting label={t.loading} />
            ) : null}
            {state.failed && !state.loading ? (
              <div className={s.empty} role="alert">
                <b>{t.failed}</b>
                <span>{words.t.checkConnection}</span>
                <button
                  type="button"
                  className={cn(s.btn, s.line, s.small)}
                  onClick={() => void setQuery({})}
                >
                  {words.t.tryAgain}
                </button>
              </div>
            ) : null}
            {data &&
            (bestSearch ? bestData && !best.loading : !bestOn) &&
            !state.failed &&
            jobs.length === 0 &&
            (!data.related || savedJobs) ? (
              <div className={s.empty}>
                <b>{savedJobs ? t.noSaved : t.none}</b>
                <span>
                  {savedJobs ? t.noSavedNote : chips.length ? t.noneFilters : t.noneWords}
                </span>
                {chips.length && !savedJobs ? (
                  <button
                    type="button"
                    className={cn(s.btn, s.line, s.small)}
                    onClick={() => void search(CLEAR_FILTERS)}
                  >
                    {words.t.clearFilters}
                  </button>
                ) : null}
              </div>
            ) : null}
            {data && !savedJobs && !bestList ? (
              <FewJobs
                data={data}
                q={searched}
                fitOf={fitOf}
                openId={openId}
                compact={!!openJob && !narrow}
                onOpen={openOne}
                onAlert={() => setAlertOpen(true)}
                companyHref={(slug) => linkTo(`${BOARD_PATHS.company}/${slug}`, fixture)}
              />
            ) : null}
            {showAlertLine ? (
              <div className={s.alertLine}>
                <BellIcon />
                <span>{rich(t.byEmail, { title: searched })}</span>
                <button
                  type="button"
                  className={cn(s.btn, s.line, s.small)}
                  onClick={() => setAlertOpen(true)}
                >
                  {t.createAlert}
                </button>
                <button
                  type="button"
                  className={s.x}
                  aria-label={t.hide}
                  onClick={() => setAlertNo(searched)}
                >
                  <CloseIcon />
                </button>
              </div>
            ) : null}
            {pageCount > 1 ? <Pages page={pageNow} pages={pageCount} onTurn={turn} /> : null}
          </section>

          {openJob && !narrow ? (
            <JobPanel
              job={openJob}
              sample={sample}
              fit={sample ? null : realFit(openJob.id)}
              fitLocked={fit.locked && !!fit.hasResume && !sample}
              tab={tab}
              onTab={(t) => {
                setPlaying(false);
                setTab(t);
              }}
              onClose={() => openOne(null)}
              onApply={() => setApplying(true)}
              onOpenJob={openOther}
              playing={playing}
            />
          ) : (
            <Rail
              data={data}
              note={
                <OttoNote
                  pending={viewer.loading || (!!viewer.user && fit.hasResume === null)}
                  signedIn={!!viewer.user}
                  hasResume={!!fit.hasResume}
                  byFit={byFit}
                  newToday={data?.newToday ?? 0}
                  onFit={() => sortBy("fit")}
                />
              }
              companyHref={(slug) => linkTo(`${BOARD_PATHS.company}/${slug}`, fixture)}
              companiesHref={linkTo(BOARD_PATHS.companies, fixture)}
            />
          )}
        </div>

        <Browse
          facets={initial?.facets ?? (filtered ? null : (data?.facets ?? null))}
          startups={startups}
          onPick={(patch) => {
            openOne(null);
            toTop();
            void search({ ...CLEAR_FILTERS, q: "", where: "", ...patch });
          }}
        />
      </main>

      {applying && openJob && !narrow ? (
        <ApplyWindow job={openJob} onClose={() => setApplying(false)} />
      ) : null}
      {narrow ? (
        <JobSheet open={!!openJob} onClose={() => openOne(null)} title={openJob?.title ?? t.job}>
          {openJob ? (
            <>
              <JobPanel
                job={openJob}
                sample={sample}
                fit={sample ? null : realFit(openJob.id)}
                fitLocked={fit.locked && !!fit.hasResume && !sample}
                tab={tab}
                onTab={(t) => {
                  setPlaying(false);
                  setTab(t);
                }}
                onClose={() => openOne(null)}
                onApply={() => setApplying(true)}
                onOpenJob={openOther}
                playing={playing}
              />
              {applying ? <ApplyWindow job={openJob} onClose={() => setApplying(false)} /> : null}
            </>
          ) : null}
        </JobSheet>
      ) : null}
      <Sheet
        open={filtersOpen && narrow}
        onClose={() => setFiltersOpen(false)}
        label={words.t.filters.title}
      >
        <div className={s.sheetIn}>
          <div className={s.sheetH}>
            <h2>{words.t.filters.title}</h2>
            {chips.length ? (
              <button type="button" className={s.clear} onClick={() => void search(CLEAR_FILTERS)}>
                {words.t.clearAll}
              </button>
            ) : null}
            <button
              type="button"
              className={s.x}
              onClick={() => setFiltersOpen(false)}
              aria-label={words.t.filters.close}
            >
              <CloseIcon />
            </button>
          </div>
          <div className={s.sheetBody}>
            <FilterSide
              inSheet
              query={query}
              facets={data?.facets ?? null}
              onChange={(patch) => void search(patch)}
            />
          </div>
          <div className={s.sheetFoot}>
            <button
              type="button"
              className={cn(s.btn, s.fern, s.big, s.wide)}
              onClick={() => setFiltersOpen(false)}
            >
              {data ? count(t.show, total) : t.showAny}
            </button>
          </div>
        </div>
      </Sheet>
      {tracking ? <Tracker job={tracking} /> : null}
      <OttoDirector board={director} />
    </div>
  );
}
