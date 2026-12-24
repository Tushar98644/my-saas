import { useCallback, useEffect, useState } from "react";

export type Arrival = { back: boolean; y: number };
let last: Arrival | null = null;
export const arrival = () => last;

const VISITS_KEPT = 50;
const visits = new Map<string, Map<string, unknown>>();
let here = new Map<string, unknown>();

export function arrived(visit: string, now: Arrival | null = null): void {
  last = now;
  here = visits.get(visit) ?? new Map<string, unknown>();
  visits.delete(visit);
  visits.set(visit, here);
  for (const old of visits.keys()) {
    if (visits.size <= VISITS_KEPT) break;
    visits.delete(old);
  }
}
export const keep = (name: string, value: unknown) => void here.set(name, value);
export const keptHere = (name: string) => (last?.back ? here.get(name) : undefined);

export function useKept<T>(name: string, first: T) {
  const [value, setValue] = useState(first);
  // After the first draw, which must match the printed page.
  useEffect(() => {
    const was = keptHere(name) as T | undefined;
    // eslint-disable-next-line react-hooks/set-state-in-effect -- only this document's memory knows it
    if (was !== undefined) setValue(was);
  }, [name]);
  const change = useCallback(
    (next: T | ((was: T) => T)) =>
      setValue((was) => {
        const now = typeof next === "function" ? (next as (was: T) => T)(was) : next;
        keep(name, now);
        return now;
      }),
    [name],
  );
  return [value, change] as const;
}
