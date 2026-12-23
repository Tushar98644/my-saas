"use client";

// The jobs an account saved, and its way to the employer's own post.
import { useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import { SAVED_JOB_LIMITS } from "@/config/plans";
import { fmt } from "@/i18n/fmt";
import { api, isApiError } from "@/lib/api/client";
import { useAppQueryClient } from "@/lib/queries/client";
import { JOB_MATCHES, queryKeys } from "@/lib/queries/keys";
import { postQuery, savedIdsQuery } from "../data/queries";
import { openProSheet } from "../pro/pro-sheet";
import { useViewer } from "../search/use-viewer";
import { useBoardWords } from "../ui/words";

// Each place reads only what it shows, so a click on one bookmark redraws that one row.
function useSavedIds<T>(select: (ids: ReadonlySet<string>) => T): T | undefined {
  const { user } = useViewer();
  return useQuery(
    { ...savedIdsQuery(user?.id ?? ""), enabled: !!user, select },
    useAppQueryClient(),
  ).data;
}

export const useSavedCount = (): number => useSavedIds((ids) => ids.size) ?? 0;

// One job's bookmark: shown at once, put back when it didn't save.
export function useSavedJob(jobId: string): { saved: boolean; toggle: () => void } {
  const client = useAppQueryClient();
  const { user, pro } = useViewer();
  const userId = user?.id ?? "";
  const saved = useSavedIds((ids) => ids.has(jobId)) ?? false;
  const { t } = useBoardWords();
  const { queryKey } = savedIdsQuery(userId);
  const { mutate } = useMutation(
    {
      // The open panel goes from job to job: with a key of its own, a save under way stays with the job it is for.
      mutationKey: ["save-job", userId, jobId],
      // Two quick clicks reach the server in their order.
      scope: { id: `save-${jobId}` },
      mutationFn: (on: boolean) => (on ? api.saveJob(jobId) : api.unsaveJob(jobId)),
      onMutate: async (on) => {
        await client.cancelQueries({ queryKey });
        mark(on);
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
      onSettled: () => {
        // The list itself is read again when it is next opened.
        void client.invalidateQueries({
          queryKey: queryKeys.savedJobs(userId),
          refetchType: "none",
        });
        // The extension's posts say which of these jobs they are.
        void client.invalidateQueries({
          queryKey: queryKeys.savedPosts(userId),
          refetchType: "none",
        });
        // The Jobs tab opens on the list it showed last, whose bookmarks are now old.
        void client.invalidateQueries({ queryKey: JOB_MATCHES, refetchType: "none" });
        void import("@/lib/queries/matches-memory").then(
          (memory) => memory.forgetMatches(),
          () => {},
        );
        // Pressed before the ids were there: they are read now.
        if (!client.getQueryData(queryKey)) void client.invalidateQueries({ queryKey });
      },
    },
    client,
  );
  function mark(on: boolean) {
    client.setQueryData(queryKey, (ids) => {
      if (!ids) return undefined;
      const next = new Set(ids);
      if (on) next.add(jobId);
      else next.delete(jobId);
      return next;
    });
  }
  // Free is full: said at once, without asking the server for a refusal.
  const offerPro = () => openProSheet(fmt(t.jobs.saveFull, SAVED_JOB_LIMITS));
  const toggle = () => {
    const held = client.getQueryData(queryKey)?.size ?? 0;
    if (!saved && !pro && held >= SAVED_JOB_LIMITS.free) offerPro();
    else mutate(!saved);
  };
  return { saved, toggle };
}

// Opens one job's own post on the employer's site, for Pro. The open panel has read it already, so there is mostly
// nothing to wait for.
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
