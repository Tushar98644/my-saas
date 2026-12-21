"use client";

import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { useAppQueryClient } from "@/lib/queries/client";
import type { PanelTab } from "./job-panel";
import { jobQuery } from "./queries";
import { queryParams, SEARCH_KEYS, type BoardJob, type BoardQuery } from "./types";
import type { useBoard } from "./use-board";

function setJobInUrl(id: string | null, mode: "push" | "replace") {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set("job", id);
  else url.searchParams.delete("job");
  if (mode === "push") window.history.pushState(null, "", url);
  else window.history.replaceState(null, "", url);
}

// The search and its filters, written into the address: a company page and Back, a reload or a shared link keep them.
// Whatever else is there (?alert=, a campaign's utm_ tags) stays for the ones who read it.
function setSearchInUrl(query: BoardQuery) {
  const url = new URL(window.location.href);
  for (const key of SEARCH_KEYS) url.searchParams.delete(key);
  const rest = [...url.searchParams];
  const next = new URLSearchParams(queryParams({ ...query, job: undefined }));
  for (const [key, value] of rest) next.append(key, value);
  url.search = next.toString();
  if (url.href !== window.location.href) window.history.replaceState(window.history.state, "", url);
}

// Where the list was when the person left the page; used once, when Back or a reload brings them here again.
const SPOT_KEY = "board-spot";
const cameBack = () => {
  const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  return entry?.type === "back_forward" || entry?.type === "reload";
};

// The home list's open job: it lives in the address, keeps the row where it was, and moves with the arrow keys.
export function useListJob({
  list,
  board: { state, open },
  jobs,
  fixture,
  narrow,
  onFailed,
}: {
  list: RefObject<HTMLDivElement | null>;
  board: Pick<ReturnType<typeof useBoard>, "state" | "open">;
  jobs: BoardJob[];
  fixture: boolean;
  narrow: boolean;
  onFailed: () => void;
}) {
  const [tab, setTab] = useState<PanelTab>("job");
  const [playing, setPlaying] = useState(false);
  const [applying, setApplying] = useState(false);
  const client = useAppQueryClient();
  const { data, openId, applied } = state;

  const listed =
    jobs.find((j) => j.id === openId) ?? data?.related?.jobs.find((j) => j.id === openId) ?? null;
  // A job from the address, or a similar one, that is not on this page of results is read on its own.
  const lone = useQuery(
    { ...jobQuery(openId ?? "", fixture), enabled: openId !== null && !listed },
    client,
  );
  const openJob = listed ?? (openId ? (lone.data ?? null) : null);

  // Opening or closing a job makes the rows shorter or taller: the row the person is on stays where it was.
  const anchor = useRef<{ id: string; top: number } | null>(null);
  const keepRow = useCallback(
    (id: string | null) => {
      const el = id ? list.current?.querySelector(`[data-job="${id}"]`) : null;
      anchor.current = el && id ? { id, top: el.getBoundingClientRect().top } : null;
    },
    [list],
  );
  const shownId = openJob?.id;
  useLayoutEffect(() => {
    const was = anchor.current;
    anchor.current = null;
    const el = was && list.current?.querySelector(`[data-job="${was.id}"]`);
    if (was && el)
      window.scrollBy({ top: el.getBoundingClientRect().top - was.top, behavior: "instant" });
  }, [shownId, list]);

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
    // Not before the address was read: the search in it would be wiped.
    if (state.ready) setSearchInUrl(applied);
  }, [applied, state.ready]);

  // Back from a company page or a post lands on the same spot, once the jobs are in.
  const loaded = state.ready && !state.loading && data !== null;
  const restored = useRef(false);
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
    if (!loaded || restored.current) return;
    restored.current = true;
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
      setApplying(false);
      if (id && !was) {
        setJobInUrl(id, "push");
        pushed.current = true;
      } else if (id) setJobInUrl(id, "replace");
      else if (pushed.current) {
        pushed.current = false;
        window.history.back();
      } else setJobInUrl(null, "replace");
    },
    [open, keepRow],
  );

  // A similar job may not be in the list, so the job itself comes along.
  const openOther = (job: BoardJob) => {
    client.setQueryData(jobQuery(job.id, fixture).queryKey, job);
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
      setApplying(false);
      open(id);
      setSearchInUrl(appliedRef.current);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [open, keepRow]);

  // When it is gone, or didn't load, the list stays.
  const loneId = listed ? null : openId;
  useEffect(() => {
    if (!loneId) return;
    let live = true;
    const close = () => {
      if (live && openRef.current === loneId) openOne(null);
    };
    client.ensureQueryData(jobQuery(loneId, fixture)).then(
      (job) => {
        if (!job) close();
      },
      () => {
        if (live) onFailed();
        close();
      },
    );
    return () => {
      live = false;
    };
  }, [loneId, fixture, client, onFailed, openOne]);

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
  }, [openId, narrow, openOne, list]);

  return {
    openJob,
    openOne,
    openOther,
    onListKey,
    seen,
    tab,
    setTab,
    playing,
    setPlaying,
    applying,
    setApplying,
  };
}
