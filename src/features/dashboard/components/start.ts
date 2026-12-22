"use client";

import { loadMeFor, meSnapshot, refreshMe } from "@/features/account/components/use-me";
import { applicationsQuery } from "@/features/applications/components/use-applications";
import { noteOpened } from "@/lib/analytics/client";
import { plantSeeds, type ApiSeeds, type SeedKey } from "@/lib/api/seeds";
import type { MeResponse } from "@/lib/api/types";
import { getQueryClient } from "@/lib/queries/client";
import { keepLists, recallLists } from "@/lib/queries/kept";
import {
  savedJobsQuery,
  savedPostsQuery,
  workProfileQuery,
  writingsQuery,
} from "@/lib/queries/options";
import { ASK_START } from "./ask-start";

type Start = {
  me: MeResponse;
  seeds: Partial<Record<SeedKey, unknown>>;
  visit?: { day: string | null; identified: boolean };
};
type AskedWindow = Window & { ottoStart?: Promise<Start | null> };

const SEEDS: readonly SeedKey[] = [
  "workProfile",
  "accountSetup",
  "applications",
  "applicationsNext",
  "savedJobs",
  "writings",
  "savedPosts",
  "resumeVersions",
  "applicationThread",
  "extension",
  "emailUpdates",
];

// An answer older than this is asked for again by the next page: one request, not one for each list gone stale.
const AGAIN_MS = 5 * 60_000;
let startedAt = 0;

// Before any page asks: what this browser kept shows first, and one request brings the rest. `again` is false in the
// studio, which is open without an account too.
export function startApp(pathname: string, again = true): void {
  const now = Date.now();
  const first = startedAt === 0;
  if (!first && (!again || now - startedAt < AGAIN_MS)) return;
  startedAt = now;
  const client = getQueryClient();
  if (first) recallLists(client);
  // Moving here from another page, this one's HTML was never read, so its script hasn't run.
  if (!first || !(window as AskedWindow).ottoStart) {
    const script = document.createElement("script");
    script.text = ASK_START;
    document.head.append(script);
  }
  const start = (window as AskedWindow).ottoStart ?? Promise.resolve(null);
  const seeds: ApiSeeds = { me: start.then((answer) => answer?.me ?? null) };
  for (const key of SEEDS) seeds[key] = start.then((answer) => answer?.seeds[key] ?? null);
  plantSeeds(seeds, now, !first);
  if (first) loadMeFor(pathname);
  else void refreshMe();
  void start
    .then((answer) => {
      if (answer?.visit) noteOpened(answer.visit);
      const userId = answer?.me.user?.id;
      if (!userId) return;
      const fresh = { staleTime: 0 };
      return Promise.allSettled([
        client.fetchQuery({ ...applicationsQuery(userId), ...fresh }),
        client.fetchQuery({ ...savedJobsQuery(userId), ...fresh }),
        client.fetchQuery({ ...savedPostsQuery(userId), ...fresh }),
        client.fetchQuery({ ...writingsQuery(userId), ...fresh }),
        client.fetchQuery({ ...workProfileQuery(userId), ...fresh }),
      ]);
    })
    .catch(() => {});
  if (first)
    window.addEventListener("pagehide", () => {
      const userId = meSnapshot().me?.user?.id;
      if (userId) keepLists(client, userId);
    });
}
