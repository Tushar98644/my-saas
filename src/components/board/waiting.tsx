"use client";

import { useEffect, useState } from "react";
import s from "./board.module.css";

// Whether something has been loading long enough to say so: a quick answer never flashes a placeholder.
const SLOW_MS = 160;

export function useSlow(loading: boolean): boolean {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!loading) return;
    const timer = window.setTimeout(() => setSlow(true), SLOW_MS);
    return () => {
      window.clearTimeout(timer);
      setSlow(false);
    };
  }, [loading]);
  return loading && slow;
}

// Rows in the shape of the list that is coming.
export function ListWaiting({ label, rows = 8 }: { label: string; rows?: number }) {
  return (
    <div className={s.skel} role="status" aria-label={label}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className={s.skelRow} aria-hidden>
          <i />
          <div>
            <i />
            <i />
            <i />
          </div>
        </div>
      ))}
    </div>
  );
}
