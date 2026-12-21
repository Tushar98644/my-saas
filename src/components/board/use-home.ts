"use client";

import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useMemo, useState, type RefObject } from "react";
import { toast } from "@/components/ui/toast";
import type { SavedJob } from "@/lib/job-feed/types";
import { useAppQueryClient } from "@/lib/queries/client";
import { savedJobsQuery } from "@/lib/queries/options";
import { filterChips, filterPills, NOT_PILLS } from "./filters";
import { sampleFit } from "./sample-resume";
import { useNarrow } from "./sheet";
import type { BoardJob, BoardQuery, BoardResponse } from "./types";
import { fitOrder, useBoard } from "./use-board";
import { useBest, useFit } from "./use-fit";
import { useListJob } from "./use-list-job";
import { useViewer } from "./use-viewer";
import { useSlow } from "./waiting";
import { useBoardWords } from "./words";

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
export function useHome(
  initial: BoardResponse | null,
  fixture: boolean,
  list: RefObject<HTMLDivElement | null>,
) {
  const board = useBoard(initial, fixture, undefined, { correct: true, address: true });
  const { state, setQuery, setExact, draft, useSample: setSample } = board;
  const words = useBoardWords();
  const t = words.t.jobs;
  const viewer = useViewer();
  const [alertOpen, setAlertOpen] = useState(false);
  const [alertBack, setAlertBack] = useState(false);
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
  // The nav's Saved link on the other pages opens the board with ?saved=1.
  useEffect(() => {
    if (!pro || !userId) return;
    const url = new URL(window.location.href);
    if (!url.searchParams.has("saved")) return;
    url.searchParams.delete("saved");
    window.history.replaceState(window.history.state, "", url);
    void loadSaved(userId);
  }, [pro, userId, loadSaved]);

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
  const { query, data, sample, applied } = state;
  const pageIds = useMemo(() => (data?.jobs ?? []).map((j) => j.id), [data]);
  const fit = useFit(pageIds, fixture || sample ? null : userId);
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
    return sample ? fitOrder(all) : all;
  }, [data, sample, savedJobs, byFit, bestData]);
  const open = useListJob({ list, board, jobs, fixture, narrow, onFailed: loadFailed });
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
    setFitAsk(false);
    setFitSort(false);
    setSample(false);
    if (query.sort !== mode) void setQuery({ sort: mode });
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
    else void setQuery({ page });
  };
  const pageNow = byFit ? (bestData?.page ?? 1) : (data?.page ?? 1);
  const pageCount = savedJobs ? 1 : byFit ? (bestData?.pages ?? 1) : (data?.pages ?? 1);

  const chips = filterChips(applied, words);
  // A pressed pill already shows its filter, so only the other filters get a removable chip.
  const pills = filterPills(applied, data?.facets ?? null, words);
  const otherChips = chips.filter((chip) => !NOT_PILLS.has(chip.key));
  const searched = applied.q.trim();
  const filtered = !!searched || !!applied.where.trim() || chips.length > 0;
  const total = data?.total ?? 0;
  const showAlertLine =
    !!viewer.user && !!searched && !savedJobs && !bestList && total >= 10 && alertNo !== searched;

  return {
    fixture,
    narrow,
    viewer,
    state,
    draft,
    setSample,
    setQuery,
    search,
    turn,
    toTop,
    open,
    jobs,
    waiting,
    chips,
    otherChips,
    pills,
    searched,
    filtered,
    total,
    pageNow,
    pageCount,
    saved: { jobs: savedJobs, toggle: showSaved },
    fit: { mine: fit, of: fitOf, real: realFit, ask: fitAsk, setAsk: setFitAsk },
    best: { ...best, on: byFit, list: bestList, search: bestSearch, data: bestData },
    sortBy,
    sortNow,
    // The job alert: its box, and the line under a search offering one.
    alert: {
      open: alertOpen,
      back: alertBack,
      line: showAlertLine,
      hideLine: () => setAlertNo(searched),
      show: () => setAlertOpen(true),
      close: () => {
        setAlertOpen(false);
        setAlertBack(false);
      },
    },
    // The person's own words, after the search corrected them.
    searchExactly: () => {
      if (byFit) best.load(1);
      void setExact(state.instead ?? "");
    },
  };
}

export type Home = ReturnType<typeof useHome>;
