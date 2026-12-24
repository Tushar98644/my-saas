"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import { ROUTES } from "@/components/site/routes";
import { unprefixedPath } from "@/i18n/pages";

// Moves use history.pushState, which Next's router follows, so they ask the server nothing.
export const KEPT_VIEWS = [
  ROUTES.dashboard,
  ROUTES.dashboardApplications,
  ROUTES.dashboardJobs,
  ROUTES.dashboardResumes,
] as const;
export type KeptView = (typeof KEPT_VIEWS)[number];

export const isKeptView = (path: string): path is KeptView =>
  (KEPT_VIEWS as readonly string[]).includes(path);

const HUB = `${ROUTES.dashboardApplications}/`;
export const hubIdOf = (path: string): string | null =>
  path.startsWith(HUB) ? decodeURIComponent(path.slice(HUB.length)) || null : null;

const listeners = new Set<() => void>();
let mounted = 0;

const notify = () => {
  for (const listener of listeners) listener();
};

function subscribe(listener: () => void) {
  listeners.add(listener);
  window.addEventListener("popstate", listener);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("popstate", listener);
  };
}

export function viewsMounted(): () => void {
  mounted += 1;
  return () => void (mounted -= 1);
}

export function canOpen(href: string): boolean {
  if (mounted === 0) return false;
  const url = new URL(href, window.location.href);
  const path = unprefixedPath(url.pathname);
  return url.origin === window.location.origin && (isKeptView(path) || hubIdOf(path) !== null);
}

export function openView(href: string): boolean {
  if (!canOpen(href)) return false;
  const url = new URL(href, window.location.href);
  window.history.pushState(null, "", `${url.pathname}${url.search}${url.hash}`);
  notify();
  window.scrollTo(0, 0);
  return true;
}

const address = () => `${window.location.pathname}${window.location.search}`;

export function useAddress(pathname: string): { path: string; search: string } {
  const now = useSyncExternalStore(subscribe, address, () => pathname);
  useLayoutEffect(notify, [pathname]);
  const at = now.indexOf("?");
  return {
    path: unprefixedPath(at < 0 ? now : now.slice(0, at)),
    search: at < 0 ? "" : now.slice(at),
  };
}
