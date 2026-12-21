"use client";

// The jobs a Pro account saved, and its way to the employer's own post.
import { queryOptions, useMutation, useQuery } from "@tanstack/react-query";
import { toast } from "@/components/ui/toast";
import { api } from "@/lib/api/client";
import { useAppQueryClient } from "@/lib/queries/client";
import { queryKeys } from "@/lib/queries/keys";
import { savedJobsQuery } from "@/lib/queries/options";
import { postQuery } from "../queries";
import { useViewer } from "../use-viewer";
import { useBoardWords } from "../words";

// The ids of the saved jobs, for the bookmarks: the dashboard's own list, asked for once between them.
export const savedIdsQuery = (userId: string) =>
  queryOptions({
    queryKey: ["saved-job-ids", userId] as const,
    queryFn: async ({ client }): Promise<ReadonlySet<string>> => {
      const jobs = await client.fetchQuery(savedJobsQuery(userId));
      return new Set(jobs.map((job) => job.id));
    },
    structuralSharing: false,
    staleTime: 10 * 60_000,
  });

// Saving is Pro's. Each place reads only what it shows, so a click on one bookmark redraws that one row.
function useSavedIds<T>(select: (ids: ReadonlySet<string>) => T): T | undefined {
  const { user, pro } = useViewer();
  return useQuery({ ...savedIdsQuery(user?.id ?? ""), enabled: pro, select }, useAppQueryClient())
    .data;
}

export const useSavedCount = (): number => useSavedIds((ids) => ids.size) ?? 0;

// One job's bookmark: shown at once, put back when it didn't save.
export function useSavedJob(jobId: string): { saved: boolean; toggle: () => void } {
  const client = useAppQueryClient();
  const userId = useViewer().user?.id ?? "";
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
      onError: (_, on) => {
        mark(!on);
        toast({ title: t.alert.failed, variant: "error" });
      },
      onSettled: () => {
        // The list itself is read again when it is next opened.
        void client.invalidateQueries({
          queryKey: queryKeys.savedJobs(userId),
          refetchType: "none",
        });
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
  return { saved, toggle: () => mutate(!saved) };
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
