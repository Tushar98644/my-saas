"use client";

import { useEffect, useState } from "react";
import { useSessionUserId } from "@/features/account/components/sign-in/session-user";
import type { JobMatchesResponse } from "@/lib/api/types";
import { useAppQueryClient } from "@/lib/queries/client";
import { keptMatches } from "@/lib/queries/matches-memory";
import type { Resume } from "@/features/resume/lib/schema";

export type HomeMatches =
  | { status: "loading" }
  | { status: "error"; retry: () => void }
  | { status: "ready"; data: JobMatchesResponse | null };

type Loaded = { key: string; data: JobMatchesResponse | null } | { key: string; failed: true };

export function useHomeMatches(resumes: readonly Resume[], own: readonly Resume[]): HomeMatches {
  const client = useAppQueryClient();
  const userId = useSessionUserId();
  const [attempt, setAttempt] = useState(0);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const enabled = userId !== null && own.length > 0;
  const key = `${userId ?? ""}:${attempt}`;

  useEffect(() => {
    if (!enabled || !userId) return;
    let live = true;
    const ids = new Set(own.map((resume) => resume.id));
    // The last list kept on this device shows first, and stays if the fresh one can't be read.
    const kept = keptMatches(userId);
    // eslint-disable-next-line react-hooks/set-state-in-effect -- what the device kept is only known in the browser
    if (kept) setLoaded((was) => (was?.key === key ? was : { key, data: kept }));
    import("./load-matches")
      .then(({ loadHomeMatches }) => loadHomeMatches(client, userId, resumes, ids))
      .then(
        (data) => {
          if (live) setLoaded({ key, data });
        },
        () => {
          if (live && !kept) setLoaded({ key, failed: true });
        },
      );
    return () => {
      live = false;
    };
  }, [enabled, userId, client, resumes, own, key]);

  if (!enabled) return { status: "ready", data: null };
  if (!loaded || loaded.key !== key) return { status: "loading" };
  if ("failed" in loaded) return { status: "error", retry: () => setAttempt((n) => n + 1) };
  return { status: "ready", data: loaded.data };
}
