"use client";

import { useQuery } from "@tanstack/react-query";
import { useCallback, useEffect } from "react";
import { toast } from "@/components/ui/toast";
import { useAppQueryClient } from "@/lib/queries/client";
import { jobFromAddress, setJobInAddress } from "../address";
import { jobQuery } from "../queries";
import type { useBoard } from "../use-board";
import { useBoardWords } from "../words";

// The open job of a company's or a city's page. It stays in the address (?job=), so a reload, sign-in and checkout come
// back to it; one that is not on this page of the list is read on its own.
export function useOpenJob({ state, open }: ReturnType<typeof useBoard>, fixture: boolean) {
  const { t } = useBoardWords();
  const { openId, data } = state;
  const show = useCallback(
    (id: string | null) => {
      open(id);
      setJobInAddress(id);
    },
    [open],
  );
  useEffect(() => {
    const id = jobFromAddress();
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
    show(null);
  }, [missing, lone.isError, show, t]);

  return { openJob: listed ?? (alone ? (lone.data ?? null) : null), show };
}
