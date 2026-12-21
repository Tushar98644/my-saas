"use client";

import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import {
  anchorOf,
  DEFAULT_TAB,
  isAccountTab,
  tabForAnchor,
  tabFromLocation,
  tabUrl,
  type AccountTab,
} from "./account-tab-state";

type NavigationTarget = { navigation?: EventTarget };
type ScrollTarget = { id: string; at: number };

const SETTLE_MS = 2000;
const PERSON_SCROLLS = ["wheel", "touchmove", "keydown", "pointerdown"] as const;

// Cards above can still be loading and push the section down, so it stays in view until the page settles or the person scrolls.
function keepInView(target: HTMLElement) {
  const observer = new ResizeObserver(() => target.scrollIntoView({ block: "start" }));
  const stop = () => {
    observer.disconnect();
    window.clearTimeout(timer);
    for (const name of PERSON_SCROLLS) window.removeEventListener(name, stop);
  };
  const timer = window.setTimeout(stop, SETTLE_MS);
  for (const name of PERSON_SCROLLS) window.addEventListener(name, stop, { passive: true });
  observer.observe(document.body);
}

function scrollToSection(id: string): boolean {
  const target = document.getElementById(id);
  if (!target) return false;
  const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  target.scrollIntoView({ block: "start", behavior: smooth ? "smooth" : "auto" });
  if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
  target.focus({ preventScroll: true });
  keepInView(target);
  return true;
}

export function useAccountTab(): [AccountTab, (tab: AccountTab) => void] {
  const searchParams = useSearchParams();
  const asked = searchParams.get("tab");
  const [tab, setTab] = useState<AccountTab>(() =>
    tabFromLocation(
      searchParams.toString(),
      typeof window === "undefined" ? "" : window.location.hash,
    ),
  );
  const [seen, setSeen] = useState(asked);
  const [scrollTo, setScrollTo] = useState<ScrollTarget | null>(null);
  if (asked !== seen) {
    setSeen(asked);
    setTab(isAccountTab(asked) ? asked : DEFAULT_TAB);
  }

  // The page can open before the router writes the anchor into the address, and a link from the sidebar can land while it's open.
  useEffect(() => {
    const follow = () => {
      const id = anchorOf(window.location.hash);
      const next = tabForAnchor(id);
      if (!next) return;
      setTab(next);
      setScrollTo({ id, at: Date.now() });
    };
    const onChange = () => follow();
    const navigation = (window as NavigationTarget).navigation;
    window.addEventListener("hashchange", onChange);
    window.addEventListener("popstate", onChange);
    navigation?.addEventListener("currententrychange", onChange);
    const mount = window.setTimeout(follow, 0);
    return () => {
      window.clearTimeout(mount);
      window.removeEventListener("hashchange", onChange);
      window.removeEventListener("popstate", onChange);
      navigation?.removeEventListener("currententrychange", onChange);
    };
  }, []);

  useEffect(() => {
    if (!scrollTo) return;
    // A tab whose code is still loading has no sections yet.
    let tries = 0;
    const timer = window.setInterval(() => {
      tries += 1;
      if (scrollToSection(scrollTo.id) || tries > 50) window.clearInterval(timer);
    }, 50);
    return () => window.clearInterval(timer);
  }, [scrollTo]);

  const select = useCallback((next: AccountTab) => {
    setTab(next);
    window.history.replaceState(null, "", tabUrl(window.location.href, next));
  }, []);

  return [tab, select];
}
