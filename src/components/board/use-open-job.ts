"use client";

import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { toast } from "@/components/ui/toast";
import { useAppQueryClient } from "@/lib/queries/client";
import type { PanelTab } from "./job-panel";
import { jobQuery } from "./queries";
import type { useBoard } from "./use-board";
import { useBoardWords } from "./words";

function setJobInAddress(id: string | null) {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set("job", id);
  else url.searchParams.delete("job");
  window.history.replaceState(window.history.state, "", url);
}

// The open job of a company's or a city's page. It stays in the address (?job=), so a reload, sign-in and checkout come
// back to it; one that is not on this page of the list is read on its own.
export function useOpenJob({ state, open }: ReturnType<typeof useBoard>, fixture: boolean) {
  const [tab, setTab] = useState<PanelTab>("job");
  const [applying, setApplying] = useState(false);
  const { t } = useBoardWords();
  const { openId, data } = state;
  const show = useCallback(
    (id: string | null) => {
      open(id);
      setTab("job");
      setApplying(false);
      setJobInAddress(id);
    },
    [open],
  );
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("job");
    if (id) open(id);
  }, [open]);

  const listed = data?.jobs.find((job) => job.id === openId) ?? null;
  const alone = openId !== null && !listed && !state.loading;
  const lone = useQuery(
    { ...jobQuery(openId ?? "", fixture), enabled: alone },
    useAppQueryClient(),
  );
  // Gone, or it didn't load: the list stays.
  const missing = alone && (lone.data === null || lone.isError);
  useEffect(() => {
    if (!missing) return;
    if (lone.isError)
      toast({ title: t.jobs.failed, description: t.checkConnection, variant: "error" });
    // eslint-disable-next-line react-hooks/set-state-in-effect -- the answer closes it, and the address with it
    show(null);
  }, [missing, lone.isError, show, t]);

  return {
    openJob: listed ?? (alone ? (lone.data ?? null) : null),
    show,
    tab,
    setTab,
    applying,
    setApplying,
  };
}
