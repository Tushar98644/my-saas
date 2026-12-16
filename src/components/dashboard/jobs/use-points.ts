"use client";

import { useCallback, useEffect, useState } from "react";
import { api } from "@/lib/api/client";
import { earn, type PointKind, type PointsSummary } from "@/lib/points/types";

// The person's streak and points: read once, then counted here after each step until the next visit.
export function usePoints(enabled: boolean) {
  const [points, setPoints] = useState<PointsSummary | null>(null);
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    api
      .points()
      .then((res) => {
        if (live) setPoints(res.points);
      })
      .catch(() => undefined);
    return () => {
      live = false;
    };
  }, [enabled]);
  const bump = useCallback(
    (kind: PointKind) => setPoints((current) => (current ? earn(current, kind) : current)),
    [],
  );
  return { points, bump };
}
