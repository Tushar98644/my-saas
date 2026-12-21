"use client";

import { useEffect, useState } from "react";

// The value once it has stayed the same for `ms`; until then the one before (at first, `start`).
export function useSettledValue<T>(value: T, ms: number, start: T = value): T {
  const [settled, setSettled] = useState(start);
  useEffect(() => {
    const timer = window.setTimeout(() => setSettled(value), ms);
    return () => window.clearTimeout(timer);
  }, [value, ms]);
  return settled;
}
