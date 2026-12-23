"use client";

import type { QueryClient } from "@tanstack/react-query";
import { ROUTES } from "@/components/site/routes";
import { hasProTools } from "@/config/plans";
import type { SessionUser } from "@/features/auth/lib/types";
import { getQueryClient } from "@/lib/queries/client";
import {
  savedJobsQuery,
  savedPostsQuery,
  workProfileQuery,
  writingsQuery,
} from "@/lib/queries/options";
import { applicationsQuery } from "@/features/applications/components/use-applications";
import { startIsDue } from "./start";

type Prefetch = (client: QueryClient, user: SessionUser) => Promise<unknown>[];

const lists: Prefetch = (client, user) => [
  client.prefetchQuery(applicationsQuery(user.id)),
  ...(hasProTools(user.plan) ? [client.prefetchQuery(savedJobsQuery(user.id))] : []),
];

const matches: Prefetch = (client, user) => [
  import("@/features/jobs/components/prefetch-matches").then(({ prefetchMatches }) =>
    prefetchMatches(client, user.id),
  ),
];

const PAGES: Record<string, Prefetch> = {
  [ROUTES.dashboard]: (client, user) => [
    ...lists(client, user),
    client.prefetchQuery(workProfileQuery(user.id)),
  ],
  [ROUTES.dashboardResumes]: lists,
  // Both start now: matches wait only for the work profile, never the applications list.
  [ROUTES.dashboardJobs]: (client, user) => [
    client.prefetchQuery(workProfileQuery(user.id)),
    client.prefetchQuery(applicationsQuery(user.id)),
    ...matches(client, user),
  ],
  [ROUTES.dashboardApplications]: (client, user) => [
    client.prefetchQuery(applicationsQuery(user.id)),
    client.prefetchQuery(savedJobsQuery(user.id)),
    client.prefetchQuery(writingsQuery(user.id)),
    client.prefetchQuery(savedPostsQuery(user.id)),
  ],
};

export function prefetchPageData(href: string, user: SessionUser | null): void {
  // The click will ask for every list at once (start.ts), all but the matches: here each would be a request of its own.
  const prefetch = !startIsDue() ? PAGES[href] : href === ROUTES.dashboardJobs ? matches : null;
  if (!user || !prefetch) return;
  void Promise.allSettled(prefetch(getQueryClient(), user));
}
