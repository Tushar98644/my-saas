"use client";

import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState, type RefObject } from "react";
import { toast } from "@/components/ui/toast";
import type { LookingForChoice, SavedJob } from "@/features/jobs/lib/types";
import { useAppQueryClient } from "@/lib/queries/client";
import { savedJobsQuery } from "@/lib/queries/options";
import { takeFromAddress } from "../search/address";
import { takeAlert } from "./alert-choice";
import { filterChips, filterPills, NOT_PILLS } from "../search/filter-chips";
import { useOwnCounts } from "../search/use-own-counts";
import { sampleFit } from "../tour/sample-resume";
import { useNarrow } from "../ui/sheet";
import type { BoardJob, BoardQuery, BoardResponse } from "../data/types";
import { useBoard } from "../search/use-board";
import { useBest, useFit } from "../search/use-fit";
import { useListJob } from "./use-list-job";
import { useViewer } from "../search/use-viewer";
import { useSlow } from "../ui/waiting";
import { useBoardWords } from "../ui/words";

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

// Everything the home page knows: the search, saved jobs, "Best fit" and the open job. The parts only draw it.
export function useHome(initial: BoardResponse | null, list: RefObject<HTMLDivElement | null>) {
  const board = useBoard(initial, undefined, { correct: true, address: true });
  const { state, setQuery, setExact, draft } = board;
  // The tour's sample resume is on: cards show its fit and sort by it.
  const [sample, setSample] = useState(false);
  const words = useBoardWords();
  const t = words.t.jobs;
  const viewer = useViewer();
  // The job alert's box, open; `before` is what was chosen in it before signing in.
  const [alert, setAlert] = useState<{ before: LookingForChoice | null } | null>(null);
  const [alertNo, setAlertNo] = useState("");
  const [fitAsk, setFitAsk] = useState(false);
  // "Best fit" with the person's own resume: the page's jobs, closest first.
  const [fitSort, setFitSort] = useState(false);
  const client = useAppQueryClient();
  const [savedOpen, setSavedOpen] = useState(false);
  const narrow = useNarrow();

  const userId = viewer.user?.id ?? null;
  const savedList = useQuery(
    { ...savedJobsQuery(userId ?? ""), enabled: savedOpen && userId !== null },
    client,
  ).data;
  const savedJobs = useMemo(
    () => (savedOpen && userId ? (savedList?.map(savedRow) ?? null) : null),
    [savedOpen, userId, savedList],
  );
  // The list opens once its jobs are here; until then the board's own stay.
  const loadFailed = useCallback(
    () => toast({ title: t.failed, description: words.t.checkConnection, variant: "error" }),
    [t.failed, words.t.checkConnection],
  );
  const loadSaved = useCallback(
    (id: string) =>
      client.fetchQuery(savedJobsQuery(id)).then(() => setSavedOpen(true), loadFailed),
    [client, loadFailed],
  );
  const showSaved = () => {
    if (savedOpen) setSavedOpen(false);
    else if (userId) void loadSaved(userId);
  };
  const { pro } = viewer;
  // Back from signing in to set an alert: ?alert=1 opens it.
  useEffect(() => {
    if (!userId || takeFromAddress("alert") === null) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    setAlert({ before: takeAlert() });
  }, [userId]);
  // The nav's Saved link on the other pages opens the board with ?saved=1.
  useEffect(() => {
    if (userId && takeFromAddress("saved") !== null) void loadSaved(userId);
  }, [userId, loadSaved]);

  // "/" jumps to the search box, as on most boards.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement;
      if (event.key !== "/" || event.metaKey || event.ctrlKey || event.altKey) return;
      if (/INPUT|TEXTAREA|SELECT/.test(target.tagName) || target.isContentEditable) return;
      // Behind an open sheet the box can't be typed in.
      if (document.querySelector("dialog[open]")) return;
      event.preventDefault();
      document.getElementById("board-q")?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  const { query, data, applied } = state;
  const pageIds = useMemo(() => (data?.jobs ?? []).map((j) => j.id), [data]);
  const fit = useFit(data || !state.loading ? pageIds : null, sample ? null : userId);
  const byFit = fitSort && fit.hasResume === true && !sample;
  const best = useBest(userId, applied, !state.loading);

  const searching =
    !!applied.q.trim() || !!applied.where.trim() || filterChips(applied, words).length > 0;
  // The last search's jobs stay only for a moment: past it, placeholders say the next ones are coming.
  const waiting = useSlow(byFit ? best.loading : state.loading && !savedJobs);
  // Best fit is Free's matches of the day, or on Pro every open job or the whole search. The last keeps the
  // search's own pills and count around the list.
  const bestSearch = byFit && pro && searching;
  const bestList = byFit && !bestSearch;
  const bestData = byFit ? best.data : null;

  const jobs = useMemo(() => {
    if (savedJobs) return savedJobs;
    if (byFit) return bestData?.jobs ?? [];
    const all = data?.jobs ?? [];
    return sample ? [...all].sort((a, b) => sampleFit(b) - sampleFit(a)) : all;
  }, [data, sample, savedJobs, byFit, bestData]);
  const open = useListJob({ list, board, jobs, narrow, onFailed: loadFailed });
  const realFit = (id: string) =>
    bestData?.fits.find((f) => f.id === id) ?? fit.fits.get(id) ?? null;
  const fitOf = (job: BoardJob) => (sample ? sampleFit(job) : (realFit(job.id)?.score ?? null));

  const sortBy = (mode: "new" | "pay" | "fit") => {
    if (mode === "fit") {
      // Fit needs a resume: the person's own (fit.hasResume), or the tour's sample (setSample); else a click asks.
      if (sample) return;
      if (fit.hasResume) {
        setFitAsk(false);
        setSavedOpen(false);
        setFitSort(true);
        best.load(1);
      } else setFitAsk((on) => !on);
      return;
    }
    best.clear();
    setSavedOpen(false);
    setFitAsk(false);
    setFitSort(false);
    setSample(false);
    if (query.sort !== mode || board.locked) void setQuery({ sort: mode });
  };
  const sortNow = sample || byFit ? "fit" : query.sort;

  // A new search or filter shows its own jobs: by fit still on Pro, newest first again when Free's day was on.
  const search = (patch: Partial<BoardQuery>) => {
    setSavedOpen(false);
    if (byFit && pro) best.load(1);
    else if (byFit) {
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
    open.openOne(null);
    toTop();
    if (byFit) best.load(page);
    else void board.turn(page);
  };
  const pageNow = byFit ? (bestData?.page ?? 1) : board.page;
  const locked = byFit || savedJobs || sample ? null : board.locked;
  const pageCount = savedJobs ? 1 : byFit ? (bestData?.pages ?? 1) : (data?.pages ?? 1);

  const chips = filterChips(applied, words);
  // A pressed pill already shows its filter, so only the other filters get a removable chip.
  const facets = useOwnCounts(state, initial);
  const pills = filterPills(applied, facets, words);
  const otherChips = chips.filter((chip) => !NOT_PILLS.has(chip.key));
  const searched = applied.q.trim();
  const filtered = !!searched || !!applied.where.trim() || chips.length > 0;
  const total = data?.total ?? 0;
  const showAlertLine =
    !!viewer.user && !!searched && !savedJobs && !bestList && total >= 10 && alertNo !== searched;

  return {
    narrow,
    viewer,
    state,
    draft,
    sample,
    setSample,
    setQuery,
    search,
    turn,
    // The saved and the best-match lists are here whole.
    near: byFit || savedOpen ? undefined : board.near,
    toTop,
    open,
    jobs,
    waiting,
    chips,
    otherChips,
    facets,
    pills,
    searched,
    filtered,
    total,
    pageNow,
    pageCount,
    locked,
    saved: { jobs: savedJobs, toggle: showSaved },
    fit: { mine: fit, of: fitOf, real: realFit, ask: fitAsk, setAsk: setFitAsk },
    best: { ...best, on: byFit, list: bestList, search: bestSearch, data: bestData },
    sortBy,
    sortNow,
    // The job alert: its box, and the line under a search offering one.
    alert: {
      box: alert,
      line: showAlertLine,
      hideLine: () => setAlertNo(searched),
      show: () => setAlert({ before: null }),
      close: () => setAlert(null),
    },
    // The person's own words, after the search corrected them.
    searchExactly: () => {
      if (byFit) best.load(1);
      void setExact(state.instead ?? "");
    },
  };
}

export type Home = ReturnType<typeof useHome>;
