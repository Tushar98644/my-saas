"use client";

import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useLayoutEffect, useRef, type RefObject } from "react";
import { arrival, useKept } from "@/lib/arrival";
import { readJsonItem, removeItem, writeJsonItem } from "@/lib/browser-storage";
import { useAppQueryClient } from "@/lib/queries/client";
import { smoothly } from "@/lib/smoothly";
import { jobFromAddress, setJobInAddress, setSearchInAddress } from "../search/address";
import { openMove } from "../job/open-move";
import { jobQuery } from "../data/queries";
import type { BoardJob } from "../data/types";
import type { useBoard } from "../search/use-board";

const SPOT_KEY = "board-spot";
const NONE: ReadonlySet<string> = new Set();
const cameBack = () => {
  const [entry] = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
  return entry?.type === "back_forward" || entry?.type === "reload";
};

export function useListJob({
  list,
  board: { state, open },
  jobs,
  narrow,
  onFailed,
}: {
  list: RefObject<HTMLDivElement | null>;
  board: Pick<ReturnType<typeof useBoard>, "state" | "open">;
  jobs: BoardJob[];
  narrow: boolean;
  onFailed: () => void;
}) {
  const client = useAppQueryClient();
  const { data, openId, applied } = state;

  const listed =
    jobs.find((j) => j.id === openId) ?? data?.related?.jobs.find((j) => j.id === openId) ?? null;
  // A job that is not on this page of results is read on its own, once the results are in.
  const alone = openId !== null && !listed && state.ready && !state.loading && !state.old;
  const lone = useQuery({ ...jobQuery(openId ?? ""), enabled: alone }, client);
  const openJob = listed ?? (openId ? (lone.data ?? null) : null);
  // Opened from the tab's old copy, a job stays open when the new results don't hold it.
  useEffect(() => {
    if (state.old && listed) client.setQueryData(jobQuery(listed.id).queryKey, listed);
  }, [state.old, listed, client]);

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

  // Opening from the list adds a history step, so Back closes it; another job replaces that step.
  const openRef = useRef<string | null>(null);
  const pushed = useRef(false);
  useEffect(() => {
    openRef.current = openId;
  }, [openId]);

  const [seen, setSeen] = useKept("seen", NONE);
  const appliedRef = useRef(applied);
  useEffect(() => {
    appliedRef.current = applied;
    // Not before the address was read: the search in it would be wiped.
    if (state.ready) setSearchInAddress(applied);
  }, [applied, state.ready]);

  const loaded = state.ready && !state.loading && data !== null;
  const restored = useRef(false);
  useEffect(() => {
    const leave = () =>
      writeJsonItem(SPOT_KEY, { at: window.location.href, y: window.scrollY }, "session");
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
    const came = arrival();
    if (came) {
      if (came.back) window.scrollTo({ top: came.y, behavior: "instant" });
      return;
    }
    const spot = readJsonItem(SPOT_KEY, "session") as { at: string; y: number } | null;
    removeItem(SPOT_KEY, "session");
    if (spot?.at === window.location.href && cameBack())
      window.scrollTo({ top: spot.y, behavior: "instant" });
  }, [loaded]);

  const openOne = useCallback(
    (id: string | null) => {
      const was = openRef.current;
      openRef.current = id;
      smoothly(openMove(was, id), () => {
        keepRow(id ?? was);
        open(id);
        if (id) setSeen((ids) => (ids.has(id) ? ids : new Set(ids).add(id)));
      });
      if (id === was) return;
      if (id && !was) {
        setJobInAddress(id, true);
        pushed.current = true;
      } else if (id) setJobInAddress(id);
      else if (pushed.current) {
        pushed.current = false;
        window.history.back();
      } else setJobInAddress(null);
    },
    [open, keepRow, setSeen],
  );

  const openOther = (job: BoardJob) => {
    client.setQueryData(jobQuery(job.id).queryKey, job);
    openOne(job.id);
  };

  useEffect(() => {
    const first = jobFromAddress();
    if (first) {
      openRef.current = first;
      open(first);
    }
    const onPop = (event: PopStateEvent) => {
      const id = jobFromAddress();
      const was = openRef.current;
      pushed.current = !!id;
      openRef.current = id;
      // Closing a job steps back by itself, with the job already closed.
      if (id !== was)
        smoothly(event.hasUAVisualTransition ? null : openMove(was, id), () => {
          keepRow(id ?? was);
          open(id);
        });
      setSearchInAddress(appliedRef.current);
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [open, keepRow]);

  const loneId = alone ? openId : null;
  useEffect(() => {
    if (!loneId) return;
    let live = true;
    const close = () => {
      if (live && openRef.current === loneId) openOne(null);
    };
    client.ensureQueryData(jobQuery(loneId)).then(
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
  }, [loneId, client, onFailed, openOne]);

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
  };
}
