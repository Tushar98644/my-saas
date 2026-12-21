"use client";

import { useEffect, useEffectEvent } from "react";
import type { JobOrigin } from "@/features/tailor/components/job/job-origin";
import { linkedJob, type JobParam } from "./view";

// Read from the address bar, not page props: Back restores the cached render, the link already gone.
export function useLinkedJob(
  param: JobParam,
  ready: boolean,
  start: (jobId: string, from: JobOrigin | null) => void,
): void {
  const run = useEffectEvent(start);
  useEffect(() => {
    if (!ready) return;
    const link = linkedJob(window.location.href, param);
    if (!link) return;
    window.history.replaceState(null, "", link.rest);
    const { jobId, from } = link;
    // Not cancelled on cleanup: Strict Mode's second run finds the link gone and would lose it.
    if (jobId) window.setTimeout(() => run(jobId, from), 0);
  }, [ready, param]);
}
