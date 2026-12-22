"use client";

import { useLayoutEffect, useSyncExternalStore } from "react";
import { ROUTES } from "@/components/site/routes";
import { unprefixedPath } from "@/i18n/pages";

// The four pages of the app's menu. They stay in the browser once drawn, and moving between them asks the server
// nothing: the address changes with history.pushState, which Next's router follows (usePathname, Back, Forward).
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

// Whether a click on this address will be answered from the browser, so nothing need be fetched ahead for it.
export function canOpen(href: string): boolean {
  if (mounted === 0) return false;
  const url = new URL(href, window.location.href);
  const path = unprefixedPath(url.pathname);
  return url.origin === window.location.origin && (isKeptView(path) || hubIdOf(path) !== null);
}

// False when the address isn't one of these, or the app isn't on screen: the link then does what links do.
export function openView(href: string): boolean {
  if (!canOpen(href)) return false;
  const url = new URL(href, window.location.href);
  window.history.pushState(null, "", `${url.pathname}${url.search}${url.hash}`);
  notify();
  window.scrollTo(0, 0);
  return true;
}

const address = () => `${window.location.pathname}${window.location.search}`;

// The address as it is now, ahead of usePathname by a frame; `pathname` is Next's, for the printed page.
export function useAddress(pathname: string): { path: string; search: string } {
  const now = useSyncExternalStore(subscribe, address, () => pathname);
  // A move Next made itself (router.push): its address is set after the render that shows it.
  useLayoutEffect(notify, [pathname]);
  const at = now.indexOf("?");
  return {
    path: unprefixedPath(at < 0 ? now : now.slice(0, at)),
    search: at < 0 ? "" : now.slice(at),
  };
}
