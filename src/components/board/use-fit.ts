"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  queryParams,
  type BoardBestResponse,
  type BoardFit,
  type BoardFitResponse,
  type BoardQuery,
} from "./types";

// The signed-in person's fit for the jobs on the page (GET /api/board/fit), kept per job for the visit.
const known = new Map<string, BoardFit | null>();
let hasResumeKnown: boolean | null = null;
let lockedKnown = false;
const MAX_IDS = 20;

export type FitState = {
  fits: ReadonlyMap<string, BoardFit>;
  hasResume: boolean | null;
  // Free: jobs outside the day's best matches have no fit here.
  locked: boolean;
};

// The device's day decides when Free's matches start again, as on the dashboard.
const zone = () => encodeURIComponent(Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC");

async function fetchFits(ids: readonly string[]): Promise<void> {
  const chunks: string[][] = [];
  for (let at = 0; at < ids.length; at += MAX_IDS) chunks.push(ids.slice(at, at + MAX_IDS));
  await Promise.all(
    chunks.map(async (chunk) => {
      const res = await fetch(`/api/board/fit?ids=${chunk.join(",")}&tz=${zone()}`, {
        credentials: "same-origin",
      });
      if (!res.ok) return;
      const answer = (await res.json()) as BoardFitResponse;
      hasResumeKnown = answer.hasResume;
      lockedKnown = answer.locked;
      if (!answer.hasResume) return;
      const byId = new Map(answer.fits.map((fit) => [fit.id, fit]));
      for (const id of chunk) known.set(id, byId.get(id) ?? null);
    }),
  );
}

export function useFit(ids: readonly string[], enabled: boolean): FitState {
  // Bumped when an answer lands, so the fits below are read again.
  const [version, setVersion] = useState(0);
  const key = ids.join(",");
  useEffect(() => {
    if (!enabled || !key || hasResumeKnown === false) return;
    const missing = key.split(",").filter((id) => !known.has(id));
    if (missing.length === 0) return;
    let live = true;
    void fetchFits(missing)
      .catch(() => undefined)
      .then(() => {
        if (live) setVersion((v) => v + 1);
      });
    return () => {
      live = false;
    };
  }, [key, enabled]);
  return useMemo(() => {
    void version;
    if (!enabled) return { fits: new Map(), hasResume: null, locked: false };
    const fits = new Map<string, BoardFit>();
    for (const id of key.split(",")) {
      const fit = known.get(id);
      if (fit) fits.set(id, fit);
    }
    return { fits, hasResume: hasResumeKnown, locked: lockedKnown };
  }, [key, enabled, version]);
}

export type Best = {
  data: BoardBestResponse | null;
  loading: boolean;
  failed: boolean;
  // On Pro the search narrows it; Free's matches of the day ignore it.
  load: (page: number, search: BoardQuery) => Promise<void>;
  clear: () => void;
};

// "Best fit": Free's matches of the day, or Pro's whole list or whole search by pages.
export function useBest(): Best {
  const [state, setState] = useState<Pick<Best, "data" | "loading" | "failed">>({
    data: null,
    loading: false,
    failed: false,
  });
  // Only the newest question's answer is shown.
  const asked = useRef(0);
  const load = useCallback(async (page: number, search: BoardQuery) => {
    const turn = ++asked.current;
    setState((s) => ({ ...s, loading: true, failed: false }));
    try {
      const narrow = queryParams({ ...search, page: 1, sort: "new", job: undefined });
      const res = await fetch(
        `/api/board/fit?best=1&page=${page}&tz=${zone()}${narrow ? `&${narrow}` : ""}`,
        {
          credentials: "same-origin",
        },
      );
      if (!res.ok) throw new Error(`best ${res.status}`);
      const data = (await res.json()) as BoardBestResponse;
      hasResumeKnown = data.hasResume;
      lockedKnown = data.locked;
      for (const fit of data.fits) known.set(fit.id, fit);
      if (turn === asked.current) setState({ data, loading: false, failed: false });
    } catch {
      if (turn === asked.current) setState({ data: null, loading: false, failed: true });
    }
  }, []);
  const clear = useCallback(() => {
    asked.current++;
    setState({ data: null, loading: false, failed: false });
  }, []);
  return { ...state, load, clear };
}
