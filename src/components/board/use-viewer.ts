"use client";

// Who is looking at the board: signed out, Free or Pro. Every page's bar reads it, so it loads no query code.
import { useCallback } from "react";
import { patchMe, refreshMe, useMe } from "@/components/account/use-me";

export function useViewer() {
  const { user, loading } = useMe();
  const id = user?.id ?? null;
  const signOut = useCallback(async () => {
    if (!id) return;
    // Loaded on the click: it carries the resume store and its sync, which a visitor never needs.
    await import("@/lib/sync/use-cloud-sync")
      .then((m) => m.signOutAndRelease(id))
      .catch(() => null);
    patchMe({ user: null, usage: null, period: null });
    void refreshMe();
  }, [id]);
  return { user, loading, pro: !!user && user.plan !== "free", signOut };
}

export type Viewer = ReturnType<typeof useViewer>;
