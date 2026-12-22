"use client";

import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useRef } from "react";
import { toast } from "@/components/ui/toast";
import { useAppQueryClient } from "@/lib/queries/client";
import { smoothly } from "@/lib/smoothly";
import { jobFromAddress, setJobInAddress } from "../search/address";
import { jobQuery } from "../data/queries";
import type { useBoard } from "../search/use-board";
import { useBoardWords } from "../ui/words";
import { openMove } from "./open-move";

// The open job of a company's or a city's page. It stays in the address (?job=), so a reload, sign-in and checkout come
// back to it; one that is not on this page of the list is read on its own.
export function useOpenJob({ state, open }: ReturnType<typeof useBoard>) {
  const { t } = useBoardWords();
  const { openId, data } = state;
  // Opening one adds a history step, so Back closes it, as on the home page (use-list-job.ts).
  const opened = useRef<string | null>(null);
  const pushed = useRef(false);
  const show = useCallback(
    (id: string | null) => {
      const was = opened.current;
      opened.current = id;
      smoothly(openMove(was, id), () => open(id));
      if (id === was) return;
      if (id && !was) {
        // Closing it must not move the list back to where it was at the click: this step's own mode says so.
        window.history.scrollRestoration = "manual";
        setJobInAddress(id, true);
        window.history.scrollRestoration = "auto";
        pushed.current = true;
      } else if (id) setJobInAddress(id);
      else if (pushed.current) {
        pushed.current = false;
        window.history.back();
      } else setJobInAddress(null);
    },
    [open],
  );
  useEffect(() => {
    const read = (still: boolean) => {
      const was = opened.current;
      const id = (opened.current = jobFromAddress());
      if (id !== was) smoothly(still ? null : openMove(was, id), () => open(id));
    };
    if (jobFromAddress()) read(true);
    const onPop = (event: PopStateEvent) => {
      read(event.hasUAVisualTransition);
      pushed.current = opened.current !== null;
      // Once the browser is done with this step, so that leaving the page and coming back finds the spot again.
      window.setTimeout(() => {
        window.history.scrollRestoration = "auto";
      });
    };
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, [open]);

  const listed = data?.jobs.find((job) => job.id === openId) ?? null;
  const alone = openId !== null && !listed && !state.loading;
  const lone = useQuery({ ...jobQuery(openId ?? ""), enabled: alone }, useAppQueryClient());
  // Gone, or it didn't load: the list stays.
  const missing = alone && (lone.data === null || lone.isError);
  useEffect(() => {
    if (!missing) return;
    if (lone.isError)
      toast({ title: t.jobs.failed, description: t.checkConnection, variant: "error" });
    show(null);
  }, [missing, lone.isError, show, t]);

  return { openJob: listed ?? (alone ? (lone.data ?? null) : null), show };
}
