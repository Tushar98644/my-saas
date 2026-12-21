"use client";

import { useLayoutEffect, useRef, type RefObject } from "react";

const still = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Cards keep their place on screen when the list changes, then move to the new one (FLIP). Cards that were not
// there fade in at once: a list is for reading, so it never makes anyone wait. Children mark themselves with data-flip="<key>".
export function useFlip(container: RefObject<HTMLElement | null>, signature: string) {
  const last = useRef(new Map<string, { left: number; top: number }>());

  useLayoutEffect(() => {
    const root = container.current;
    if (!root) return;
    const items = [...root.querySelectorAll<HTMLElement>("[data-flip]")];
    const before = last.current;
    // Page positions, not window ones, so a scroll between two lists never reads as movement.
    const next = new Map<string, { left: number; top: number }>();
    for (const el of items) {
      const r = el.getBoundingClientRect();
      next.set(el.dataset.flip!, { left: r.left + window.scrollX, top: r.top + window.scrollY });
    }
    if (!still()) {
      for (const el of items) {
        const key = el.dataset.flip!;
        const to = next.get(key)!;
        const from = before.get(key);
        if (from) {
          const dx = from.left - to.left;
          const dy = from.top - to.top;
          if (Math.abs(dx) + Math.abs(dy) < 1) continue;
          el.animate(
            [{ transform: `translate(${dx}px, ${dy}px)` }, { transform: "translate(0, 0)" }],
            { duration: 240, easing: "cubic-bezier(.2,.8,.2,1)" },
          );
        } else {
          el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 140, easing: "ease-out" });
        }
      }
    }
    last.current = next;
  }, [container, signature]);
}
