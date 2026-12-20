"use client";

// Who is looking at the board: signed out, Free or Pro, and the jobs they saved.
import { useCallback, useEffect, useSyncExternalStore } from "react";
import { patchMe, refreshMe, useMe } from "@/components/account/use-me";
import { api } from "@/lib/api/client";

// One shared copy of the saved job ids, loaded once per signed-in person, for every row and panel.
let savedFor: string | null = null;
let savedIds: Set<string> = new Set();
const listeners = new Set<() => void>();
const emit = (next: Set<string>) => {
  savedIds = next;
  listeners.forEach((l) => l());
};
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};
const EMPTY = new Set<string>();

export function useViewer() {
  const { user, loading } = useMe();
  const id = user?.id ?? null;
  const saved = useSyncExternalStore(
    subscribe,
    () => (id ? savedIds : EMPTY),
    () => EMPTY,
  );

  useEffect(() => {
    if (!id || savedFor === id) return;
    savedFor = id;
    api
      .savedJobs()
      .then((r) => emit(new Set(r.jobs.map((j) => j.id))))
      .catch(() => {
        savedFor = null;
      });
  }, [id]);

  const toggleSave = useCallback(
    async (jobId: string) => {
      if (!id) return;
      const was = savedIds.has(jobId);
      const flip = (on: boolean) => {
        const next = new Set(savedIds);
        if (on) next.add(jobId);
        else next.delete(jobId);
        emit(next);
      };
      flip(!was);
      try {
        await (was ? api.unsaveJob(jobId) : api.saveJob(jobId));
      } catch {
        flip(was);
      }
    },
    [id],
  );

  const signOut = useCallback(async () => {
    if (!id) return;
    // Loaded on the click: it carries the resume store and its sync, which a visitor never needs.
    await import("@/lib/sync/use-cloud-sync")
      .then((m) => m.signOutAndRelease(id))
      .catch(() => null);
    patchMe({ user: null, usage: null, period: null });
    void refreshMe();
  }, [id]);

  return { user, loading, pro: !!user && user.plan !== "free", saved, toggleSave, signOut };
}

export type Viewer = ReturnType<typeof useViewer>;

// The apply link of one job, for Pro: read from the job's own post.
export async function openApplyLink(jobId: string) {
  const tab = window.open("about:blank", "_blank");
  try {
    const { job } = await api.jobPost(jobId);
    if (tab) tab.location.href = job.url;
    else window.location.href = job.url;
  } catch {
    tab?.close();
  }
}
