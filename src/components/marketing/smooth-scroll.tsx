"use client";

import { useEffect } from "react";

type LoadLenis = () => Promise<typeof import("lenis")>;

// Lenis leaves touch scrolling native, so phones get CSS smooth anchors instead of its per-frame loop.
function startSmoothScroll(load: LoadLenis = () => import("lenis")): () => void {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  if (window.matchMedia("(pointer: coarse)").matches) {
    const root = document.documentElement;
    root.dataset.scrollBehavior = "smooth";
    return () => {
      delete root.dataset.scrollBehavior;
    };
  }
  let stop: (() => void) | undefined;
  let cancelled = false;
  void load().then(({ default: Lenis }) => {
    if (cancelled) return;
    const lenis = new Lenis({
      lerp: 0.12,
      autoRaf: true,
      anchors: true,
      allowNestedScroll: true,
      prevent: (node) =>
        node.closest("dialog, [popover], [role=menu], [role=listbox], [data-lenis-prevent]") !==
        null,
    });
    // A link that also closes the menu shifts the page, so Lenis takes the real scroll before it aims.
    const catchUp = (event: MouseEvent) => {
      if (lenis.isScrolling === "smooth" || !(event.target instanceof Element)) return;
      if (event.target.closest('a[href*="#"]')) lenis.scrollTo(window.scrollY, { immediate: true });
    };
    document.addEventListener("click", catchUp);
    stop = () => {
      document.removeEventListener("click", catchUp);
      lenis.destroy();
    };
  });
  return () => {
    cancelled = true;
    stop?.();
  };
}

export function SmoothScroll() {
  useEffect(() => startSmoothScroll(), []);
  return null;
}
