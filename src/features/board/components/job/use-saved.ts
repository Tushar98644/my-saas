"use client";

import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import { SAVED_JOB_LIMITS } from "@/config/plans";
import { fmt } from "@/i18n/fmt";
import { limitReached } from "@/lib/analytics/free-limit";
import { api, isApiError } from "@/lib/api/client";
import { useAppQueryClient } from "@/lib/queries/client";
import { JOB_MATCHES, queryKeys } from "@/lib/queries/keys";
import { postQuery, savedIdsQuery } from "../data/queries";
import { openProSheet } from "../pro/pro-sheet";
import { useViewer } from "../search/use-viewer";
import { useBoardWords } from "../ui/words";

function useSavedIds<T>(select: (ids: ReadonlySet<string>) => T): T | undefined {
  const { user } = useViewer();
  return useQuery(
    { ...savedIdsQuery(user?.id ?? ""), enabled: !!user, select },
    useAppQueryClient(),
  ).data;
}

export const useSavedCount = (): number => useSavedIds((ids) => ids.size) ?? 0;

export function useSavedJob(jobId: string): { saved: boolean; toggle: () => void } {
  const client = useAppQueryClient();
  const { user, pro } = useViewer();
  const userId = user?.id ?? "";
  const listed = useSavedIds((ids) => ids.has(jobId));
  const { t } = useBoardWords();
  const { queryKey } = savedIdsQuery(userId);
  const { mutate, status, variables } = useMutation(
    {
      // Two quick clicks reach the server in their order.
      scope: { id: `save-${jobId}` },
      mutationFn: (on: boolean) => (on ? api.saveJob(jobId) : api.unsaveJob(jobId)),
      onMutate: async (on) => {
        await client.cancelQueries({ queryKey });
        mark(on);
        return client.getQueryData(queryKey) !== undefined;
      },
      onError: (error, on) => {
        mark(!on);
        if (isApiError(error, "upgrade_required")) offerPro();
        else
          toast({
            title: t.notSaved,
            description: isApiError(error, "bad_request") ? error.message : undefined,
            variant: "error",
          });
      },
      onSettled: (_answer, error, on, marked) => {
        void client.invalidateQueries({
          queryKey: queryKeys.savedJobs(userId),
          refetchType: "none",
        });
        void client.invalidateQueries({
          queryKey: queryKeys.savedPosts(userId),
          refetchType: "none",
        });
        void client.invalidateQueries({ queryKey: JOB_MATCHES, refetchType: "none" });
        void import("@/lib/queries/matches-memory").then(
          (memory) => memory.forgetMatches(),
          () => {},
        );
        if (marked) return;
        // The list that came since, or comes now, can be from a fit answer older than this save.
        const list = client.getQueryData(queryKey)
          ? Promise.resolve()
          : client.invalidateQueries({ queryKey });
        void list.then(() => {
          if (!error) mark(on);
        });
      },
    },
    client,
  );
  // The button's own press, shown while it is on its way or the list of saved jobs isn't known.
  const pressed = status === "error" ? !variables : (variables ?? false);
  const saved = status === "pending" || listed === undefined ? pressed : listed;
  function mark(on: boolean) {
    client.setQueryData(queryKey, (ids) => {
      if (!ids) return undefined;
      const next = new Set(ids);
      if (on) next.add(jobId);
      else next.delete(jobId);
      return next;
    });
  }
  const offerPro = () => {
    limitReached("saved_jobs");
    openProSheet("saved_jobs", fmt(t.jobs.saveFull, SAVED_JOB_LIMITS));
  };
  const toggle = () => {
    const held = client.getQueryData(queryKey)?.size ?? 0;
    if (!saved && !pro && held >= SAVED_JOB_LIMITS.free) offerPro();
    else mutate(!saved);
  };
  return { saved, toggle };
}

export function useApplyLink(jobId: string): () => Promise<void> {
  const client = useAppQueryClient();
  const { user, pro } = useViewer();
  const { t } = useBoardWords();
  const id = user?.id;
  return async () => {
    const tab = window.open("about:blank", "_blank");
    try {
      const { url } = await client.fetchQuery(postQuery(jobId, id ? { id, pro } : null));
      if (!url) throw new Error("no apply link");
      if (tab) tab.location.href = url;
      else window.location.href = url;
    } catch {
      tab?.close();
      toast({ title: t.panel.applyFailed, description: t.checkConnection, variant: "error" });
    }
  };
}
