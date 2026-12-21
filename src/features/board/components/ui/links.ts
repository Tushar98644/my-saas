"use client";

import { useCallback } from "react";
import { ROUTES } from "@/components/site/routes";
import { useLocale } from "@/i18n/client";
import { localizedPath } from "@/i18n/pages";

export { BOARD_PATHS } from "@/content/paths";

// Where the Tailor button goes: the dashboard's tailoring for this job, through sign-in when signed out.
export function tailorHref(jobId: string, signedIn: boolean): string {
  const next = `/dashboard/jobs?tailor=${jobId}`;
  return signedIn ? next : `/login?next=${encodeURIComponent(next)}`;
}

// The signed-in app's sections in the shared nav. My jobs covers the matches deck and the tracker.
export const APP_PATHS = {
  myJobs: ROUTES.dashboardApplications,
  resumes: ROUTES.dashboardResumes,
  account: ROUTES.dashboardAccount,
  trash: "/dashboard/trash",
} as const;

export function boardHref(path: string, params: Record<string, string> = {}): string {
  const query = new URLSearchParams(params).toString();
  return query ? `${path}?${query}` : path;
}

// boardHref in the reader's language: /es/map for someone reading in Spanish. Every board page is in every language.
export function useBoardHref(): typeof boardHref {
  const locale = useLocale();
  return useCallback((path, params) => localizedPath(locale, boardHref(path, params)), [locale]);
}
