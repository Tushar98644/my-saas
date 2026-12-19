"use client";

import type { QueryClient } from "@tanstack/react-query";
import { ROUTES } from "@/components/site/routes";
import { whenIdle } from "@/components/ui/lazy";
import { hasProTools } from "@/config/plans";
import type { SessionUser } from "@/lib/auth/types";
import { getQueryClient } from "@/lib/queries/client";
import {
  savedJobsQuery,
  savedPostsQuery,
  workProfileQuery,
  writingsQuery,
} from "@/lib/queries/options";
import { applicationsQuery } from "./applications/use-applications";

type Prefetch = (client: QueryClient, user: SessionUser) => Promise<unknown>[];

const PAGES: Record<string, Prefetch> = {
  [ROUTES.dashboard]: (client, user) => [
    client.prefetchQuery(applicationsQuery(user.id)),
    client.prefetchQuery(workProfileQuery(user.id)),
  ],
  // Both start now: matches wait only for the work profile, never the applications list.
  [ROUTES.dashboardJobs]: (client, user) => [
    client.prefetchQuery(workProfileQuery(user.id)),
    client.prefetchQuery(applicationsQuery(user.id)),
    import("./jobs/prefetch-matches").then(({ prefetchMatches }) =>
      prefetchMatches(client, user.id),
    ),
  ],
  [ROUTES.dashboardApplications]: (client, user) => [
    client.prefetchQuery(applicationsQuery(user.id)),
    client.prefetchQuery(savedJobsQuery(user.id)),
    client.prefetchQuery(writingsQuery(user.id)),
    client.prefetchQuery(savedPostsQuery(user.id)),
  ],
};

// After a full page load: the other pages' small reads at once, the large lists (applications, letters) when idle.
export function warmSharedReads(user: SessionUser): void {
  const client = getQueryClient();
  const pro = hasProTools(user.plan);
  if (pro) void client.prefetchQuery(savedJobsQuery(user.id));
  whenIdle(() => {
    void Promise.allSettled([
      client.prefetchQuery(applicationsQuery(user.id)),
      ...(pro ? [client.prefetchQuery(writingsQuery(user.id))] : []),
    ]);
  });
}

export function prefetchPageData(href: string, user: SessionUser | null): void {
  const prefetch = PAGES[href];
  if (!user || !prefetch) return;
  void Promise.allSettled(prefetch(getQueryClient(), user));
}
