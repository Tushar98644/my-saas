"use client";

import { useEffect, useRef, useState } from "react";
import { useBoardWords } from "../ui/words";

// A count that runs from its last value to the new one, so a filter visibly changes the numbers. The first number
// shows at once: a count climbing from 0 would say wrong numbers for a second.
export function RollingNumber({
  value,
  duration = 900,
  from,
}: {
  value: number;
  duration?: number;
  from?: number;
}) {
  const { n } = useBoardWords();
  const [shown, setShown] = useState(from ?? value);
  const current = useRef(from ?? value);

  useEffect(() => {
    const start = current.current;
    if (
      start === value ||
      start === 0 ||
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      current.current = value;
      setShown(value);
      return;
    }
    const t0 = performance.now();
    let frame = 0;
    const tick = (t: number) => {
      const p = Math.min(1, (t - t0) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      const next = Math.round(start + (value - start) * eased);
      current.current = next;
      setShown(next);
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [value, duration]);

  return <span className="tabular-nums">{n(shown)}</span>;
}
