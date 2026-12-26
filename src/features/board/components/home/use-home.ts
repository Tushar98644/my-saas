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
import { forgetResume } from "../data/queries";
import { useBoard } from "../search/use-board";
import { useBest, useFit } from "../search/use-fit";
import { useListJob } from "./use-list-job";
import { useViewer } from "../search/use-viewer";
import { useSlow } from "../ui/waiting";
import { useBoardWords } from "../ui/words";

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

export function useHome(initial: BoardResponse | null, list: RefObject<HTMLDivElement | null>) {
  const board = useBoard(initial, undefined, { correct: true, address: true });
  const { state, setQuery, setExact, draft } = board;
  const [sample, setSample] = useState(false);
  const words = useBoardWords();
  const t = words.t.jobs;
  const viewer = useViewer();
  const [alert, setAlert] = useState<{ before: LookingForChoice | null } | null>(null);
  const [alertNo, setAlertNo] = useState("");
  const [fitAsk, setFitAsk] = useState(false);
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
  const loadFailed = useCallback(
    () => toast({ title: t.failed, description: words.t.checkConnection, variant: "error" }),
    [t.failed, words.t.checkConnection],
  );
  // Open at once: the button shows its press while the jobs are on their way, and a failure closes it.
  const loadSaved = useCallback(
    (id: string) => {
      setSavedOpen(true);
      return client.fetchQuery(savedJobsQuery(id)).catch(() => {
        setSavedOpen(false);
        loadFailed();
      });
    },
    [client, loadFailed],
  );
  const showSaved = () => {
    if (savedOpen) setSavedOpen(false);
    else if (userId) void loadSaved(userId);
  };
  const { pro, loading: unknown } = viewer;
  useEffect(() => {
    if (!unknown && !userId) forgetResume();
  }, [unknown, userId]);
  useEffect(() => {
    if (!userId || takeFromAddress("alert") === null) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    setAlert({ before: takeAlert() });
  }, [userId]);
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the address is only known in the browser
    if (userId && takeFromAddress("saved") !== null) void loadSaved(userId);
  }, [userId, loadSaved]);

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
  // An old copy's jobs are not asked about: the one question about the fit waits for the new ones.
  const shownIds = state.old || (!data && state.loading) ? null : pageIds;
  const fit = useFit(shownIds, sample ? null : userId);
  const byFit = fitSort && fit.hasResume === true && !sample;
  const best = useBest(userId, applied, !state.loading);

  const searching =
    !!applied.q.trim() || !!applied.where.trim() || filterChips(applied, words).length > 0;
  const savedOn = savedOpen && userId !== null;
  const waiting = useSlow(savedOn ? !savedJobs : byFit ? best.loading : state.loading);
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
    setSavedOpen(false);
    toTop();
    if (byFit) best.load(page);
    else void board.turn(page);
  };
  const pageNow = byFit ? (bestData?.page ?? 1) : board.page;
  const locked = byFit || savedJobs || sample ? null : board.locked;
  const pageCount = savedJobs ? 1 : byFit ? (bestData?.pages ?? 1) : (data?.pages ?? 1);

  const chips = filterChips(applied, words);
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
    saved: { jobs: savedJobs, on: savedOn, toggle: showSaved },
    fit: { mine: fit, of: fitOf, real: realFit, ask: fitAsk, setAsk: setFitAsk },
    best: { ...best, on: byFit, list: bestList, search: bestSearch, data: bestData },
    sortBy,
    sortNow,
    alert: {
      box: alert,
      line: showAlertLine,
      hideLine: () => setAlertNo(searched),
      show: () => setAlert({ before: null }),
      close: () => setAlert(null),
    },
    searchExactly: () => {
      if (byFit) best.load(1);
      void setExact(state.instead ?? "");
    },
  };
}

export type Home = ReturnType<typeof useHome>;
