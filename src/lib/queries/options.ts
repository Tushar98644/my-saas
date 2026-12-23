import { queryOptions } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { Application } from "@/lib/api/types";
import { MAX_APPLICATIONS_PER_USER } from "@/config/plans";
import { APPLICATION_LIMITS } from "@/features/applications/lib/schema";
import type { WorkProfile } from "@/features/eligibility/lib/profile";
import { NO_CHOICE, type LookingForChoice } from "@/features/jobs/lib/types";
import { queryKeys } from "./keys";

const MINUTE = 60_000;

export type WorkProfileData = {
  profile: WorkProfile;
  updatedAt: number | null;
  lookingFor: LookingForChoice;
};

const MAX_APPLICATION_PAGES =
  Math.ceil(MAX_APPLICATIONS_PER_USER / APPLICATION_LIMITS.pageSize) + 1;

export const APPLICATIONS_STALE_MS = 5 * MINUTE;

export async function fetchAllApplications(): Promise<Application[]> {
  const items: Application[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < MAX_APPLICATION_PAGES; page++) {
    const res = await api.listApplications(cursor);
    items.push(...res.applications);
    cursor = res.nextCursor;
    if (cursor === null) break;
  }
  return items;
}

// Asked again on every visit: a letter or a move made elsewhere belongs in it. Leaving doesn't stop it (no signal): the
// answer is kept for the way back, and POST /api/start's is read only once.
export const applicationThreadQuery = (userId: string, id: string) =>
  queryOptions({
    queryKey: queryKeys.applicationThread(userId, id),
    queryFn: async () => (await api.applicationThread(id)).thread,
    staleTime: 0,
  });

export const extensionConnectionQuery = (userId: string) =>
  queryOptions({
    queryKey: queryKeys.extensionConnection(userId),
    queryFn: async ({ signal }) => {
      const { connection } = await api.extensionConnection(signal);
      noteExtension(connection !== null);
      return connection;
    },
    staleTime: MINUTE,
  });

export const savedJobsQuery = (userId: string) =>
  queryOptions({
    queryKey: queryKeys.savedJobs(userId),
    queryFn: async () => (await api.savedJobs()).jobs,
    staleTime: 5 * MINUTE,
  });

// Only Otto for Chrome saves posts, in another tab: with it a return to this one asks again soon, without it the list
// is as old as the others may be. Unknown counts as with it.
let extension = true;
export const noteExtension = (connected: boolean): void => {
  extension = connected;
};
export const savedPostsQuery = (userId: string) =>
  queryOptions({
    queryKey: queryKeys.savedPosts(userId),
    queryFn: async () => (await api.savedPosts()).posts,
    staleTime: () => (extension ? 30_000 : 5 * MINUTE),
  });

export const writingsQuery = (userId: string) =>
  queryOptions({
    queryKey: queryKeys.writings(userId),
    queryFn: async () => {
      const res = await api.writings();
      return { items: res.writings, total: res.total };
    },
    staleTime: 5 * MINUTE,
  });

export const billingHistoryQuery = (userId: string, planState: string) =>
  queryOptions({
    queryKey: queryKeys.billingHistory(userId, planState),
    queryFn: async () => (await api.billingHistory()).history,
    staleTime: 5 * MINUTE,
  });

export const creditQuery = (userId: string, balanceCents: number) =>
  queryOptions({
    queryKey: queryKeys.credit(userId, balanceCents),
    queryFn: async () => (await api.credit()).activity,
    staleTime: 5 * MINUTE,
  });

export const workProfileQuery = (userId: string) =>
  queryOptions({
    queryKey: queryKeys.workProfile(userId),
    queryFn: async (): Promise<WorkProfileData> => {
      const res = await api.workProfile();
      return {
        profile: res.profile,
        updatedAt: res.updatedAt,
        lookingFor: res.lookingFor ?? NO_CHOICE,
      };
    },
    staleTime: 5 * MINUTE,
  });

export const JOB_MATCHES_STALE_MS = 5 * MINUTE;
