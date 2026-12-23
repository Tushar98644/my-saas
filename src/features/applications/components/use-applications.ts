"use client";

import { queryOptions, useQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import { useSessionUserId } from "@/features/account/components/sign-in/session-user";
import { api, isApiError } from "@/lib/api/client";
import type { Application, CreateApplicationBody, UpdateApplicationBody } from "@/lib/api/types";
import { firstFollowUpAt, FOLLOW_UP_DAYS } from "@/features/applications/lib/follow-up";
import { cleanLine, normalizeJobUrl } from "@/features/applications/lib/schema";
import { isStage, stageAfter } from "@/features/applications/lib/status";
import { getQueryClient, useAppQueryClient } from "@/lib/queries/client";
import { APPLICATIONS, queryKeys, SAVED_POSTS } from "@/lib/queries/keys";
import { APPLICATIONS_STALE_MS, fetchAllApplications } from "@/lib/queries/options";
import { sortApplications, upsertApplication, withoutApplication } from "./view";

export type ApplicationsStatus = "loading" | "ready" | "error";

type Change = (items: Application[]) => Application[];

const EMPTY: Application[] = [];

// Changes made during a load, replayed over its answer so none is lost.
let replay: Change[] = [];
// Deletes in their undo window, each with the way to send it now: the server still has them, so a fresh load must not
// restore them.
const hidden = new Map<string, () => void>();
const deleting = new Map<string, Promise<unknown>>();
const creating = new Map<string, Promise<unknown>>();

export const applicationsQuery = (userId: string) =>
  queryOptions({
    queryKey: queryKeys.applications(userId),
    queryFn: async () => {
      replay = [];
      const items = await fetchAllApplications();
      const merged = replay.reduce((list, change) => change(list), sortApplications(items));
      replay = [];
      return merged.filter((item) => !hidden.has(item.id));
    },
    staleTime: APPLICATIONS_STALE_MS,
    // Every change made here patches the cache; coming back to the tab picks up other devices'.
    refetchOnWindowFocus: true,
  });

function apply(change: Change) {
  const client = getQueryClient();
  client.setQueriesData<Application[]>({ queryKey: APPLICATIONS }, (items) =>
    items ? change(items) : items,
  );
  if (client.isFetching({ queryKey: APPLICATIONS }) > 0) replay.push(change);
}

function draftApplication(id: string, body: CreateApplicationBody, now: number): Application {
  const status = body.status ?? "applied";
  const days = FOLLOW_UP_DAYS.default;
  return {
    id,
    resumeId: body.resumeId ?? null,
    resumeTitle: cleanLine(body.resumeTitle ?? ""),
    company: cleanLine(body.company),
    role: cleanLine(body.role ?? ""),
    jobUrl: normalizeJobUrl(body.jobUrl ?? "") ?? "",
    appliedAt: body.appliedAt,
    status,
    stageReached: isStage(status) ? status : "applied",
    statusChangedAt: now,
    notes: body.notes ?? "",
    followUpAt: status === "applied" ? firstFollowUpAt(body.appliedAt, now, days) : null,
    jobId: body.jobId ?? null,
    hasPrep: false,
    interviewAt: body.interviewAt ?? null,
    interviewTime: body.interviewAt == null ? null : (body.interviewTime ?? null),
    interviewZone:
      body.interviewAt == null || body.interviewTime == null ? null : (body.interviewZone ?? null),
    createdAt: now,
    updatedAt: now,
  };
}

async function created(id: string): Promise<void> {
  await creating.get(id);
}

// The server still counts a deleted application until its Undo closes, so a full plan refuses the next one. Those
// deletes are sent then, and the application once more.
async function create(body: CreateApplicationBody) {
  try {
    return await api.createApplication(body);
  } catch (error) {
    // One still being made is left out: its delete waits for its own answer, which may be this one.
    const waiting = [...hidden].filter(([id]) => !creating.has(id));
    if (!isApiError(error, "limit_reached") || waiting.length === 0) throw error;
    for (const [, sendNow] of waiting) sendNow();
    await Promise.all(waiting.map(([id]) => deleting.get(id)));
    return api.createApplication(body);
  }
}

export async function addApplication(body: CreateApplicationBody): Promise<Application> {
  const id = crypto.randomUUID();
  apply((items) => upsertApplication(items, draftApplication(id, body, Date.now())));
  const request = create({ ...body, id });
  creating.set(
    id,
    request.catch(() => undefined),
  );
  try {
    const { application } = await request;
    // The draft uses the browser's clock, so the server's copy replaces it whatever its time.
    apply((items) => upsertApplication(withoutApplication(items, id), application));
    // A post saved from the extension may be this job (SavedPost's jobId): read again when next shown.
    if (application.jobId)
      void getQueryClient().invalidateQueries({ queryKey: SAVED_POSTS, refetchType: "none" });
    return application;
  } catch (error) {
    apply((items) => withoutApplication(items, id));
    throw error;
  } finally {
    creating.delete(id);
  }
}

export async function changeApplication(
  original: Application,
  patch: UpdateApplicationBody,
): Promise<Application> {
  const { status, followUpAt, interviewAt, interviewTime, interviewZone } = patch;
  if (status !== undefined || followUpAt !== undefined || interviewAt !== undefined) {
    const optimistic: Application = {
      ...original,
      ...(status === undefined
        ? {}
        : {
            status,
            stageReached: stageAfter(original.stageReached, status),
            ...(status === "applied" ? {} : { followUpAt: null }),
          }),
      ...(followUpAt === undefined ? {} : { followUpAt }),
      ...(interviewAt === undefined
        ? {}
        : {
            interviewAt,
            interviewTime: interviewAt === null ? null : (interviewTime ?? null),
            interviewZone:
              interviewAt === null || interviewTime == null ? null : (interviewZone ?? null),
          }),
    };
    apply((items) => upsertApplication(items, optimistic));
  }
  try {
    await created(original.id);
    const { application } = await api.updateApplication(original.id, patch);
    apply((items) => upsertApplication(items, application));
    return application;
  } catch (error) {
    if (isApiError(error, "not_found")) apply((items) => withoutApplication(items, original.id));
    else apply((items) => upsertApplication(items, original));
    throw error;
  }
}

export function hideApplication(application: Application, sendNow: () => void = () => {}): void {
  hidden.set(application.id, sendNow);
  apply((items) => withoutApplication(items, application.id));
}

export function restoreApplication(application: Application): void {
  hidden.delete(application.id);
  apply((items) => upsertApplication(items, application));
}

export async function commitDelete(
  application: Application,
  options: { keepalive: boolean },
): Promise<void> {
  const { id } = application;
  const request = created(id).then(() => api.deleteApplication(id, options));
  deleting.set(
    id,
    request.catch(() => undefined),
  );
  try {
    await request;
    hidden.delete(id);
  } catch (error) {
    restoreApplication(application);
    throw error;
  } finally {
    deleting.delete(id);
  }
}

export function useApplications(): {
  status: ApplicationsStatus;
  items: Application[];
  retry: () => void;
} {
  const userId = useSessionUserId();
  const client = useAppQueryClient();
  const query = useQuery({ ...applicationsQuery(userId ?? ""), enabled: userId !== null }, client);
  const { refetch } = query;
  const retry = useCallback(() => void refetch(), [refetch]);

  const status: ApplicationsStatus = query.data ? "ready" : query.isError ? "error" : "loading";
  return { status, items: query.data ?? EMPTY, retry };
}
