"use client";

import { useCallback, type MouseEvent } from "react";
import { ROUTES } from "@/components/site/routes";
import { BOARD_PATHS, companyPath } from "@/content/paths";
import { useLocale } from "@/i18n/client";
import { localizedPath } from "@/i18n/pages";

export { BOARD_PATHS };

export function tailorHref(jobId: string, signedIn: boolean): string {
  const next = `/dashboard/jobs?tailor=${jobId}`;
  return signedIn ? next : `/login?next=${encodeURIComponent(next)}`;
}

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

export function useBoardHref(): typeof boardHref {
  const locale = useLocale();
  return useCallback((path, params) => localizedPath(locale, boardHref(path, params)), [locale]);
}

// A finished page is linked in English, the one language each of them has.
export function useCompanyHref(): (slug: string, page?: boolean) => string {
  const linkTo = useBoardHref();
  return useCallback(
    (slug, page) => (page ? companyPath(slug) : linkTo(`${BOARD_PATHS.company}/${slug}`)),
    [linkTo],
  );
}

export function useSignInLink() {
  const linkTo = useBoardHref();
  return {
    href: linkTo(BOARD_PATHS.signIn, { next: linkTo(BOARD_PATHS.jobs) }),
    onClick: ({ currentTarget: link }: MouseEvent<HTMLAnchorElement>) => {
      const { pathname, search } = window.location;
      if (link.pathname !== pathname)
        link.href = linkTo(BOARD_PATHS.signIn, { next: `${pathname}${search}` });
    },
  };
}
