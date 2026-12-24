"use client";

// Every page's bar reads this, so it loads no query code.
import { useCallback } from "react";
import { patchMe, refreshMe, useMe } from "@/features/account/components/use-me";

export function useViewer() {
  const { user, loading } = useMe();
  const id = user?.id ?? null;
  const signOut = useCallback(async () => {
    if (!id) return;
    // Loaded on the click: it carries the resume store and its sync, which a visitor never needs.
    const signedOut = await import("@/features/resume/lib/sync/use-cloud-sync")
      .then((m) => m.signOutAndRelease(id))
      .catch(() => null);
    // A sign-out the server never got leaves the session alive: don't say otherwise.
    if (signedOut) patchMe({ user: null, usage: null, period: null });
    void refreshMe();
  }, [id]);
  return { user, loading, pro: !!user && user.plan !== "free", signOut };
}
