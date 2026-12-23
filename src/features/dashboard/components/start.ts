"use client";

import { ROUTES } from "@/components/site/routes";
import {
  loadMeFor,
  meSnapshot,
  refreshMe,
  signedInUserId,
} from "@/features/account/components/use-me";
import { applicationsQuery } from "@/features/applications/components/use-applications";
import { unprefixedPath } from "@/i18n/pages";
import type { ExtensionConnectionResponse } from "@/features/extension/lib/types";
import { noteOpened } from "@/lib/analytics/client";
import { plantSeeds, type ApiSeeds, type SeedKey, type StartLater } from "@/lib/api/seeds";
import type { MeResponse } from "@/lib/api/types";
import { getQueryClient } from "@/lib/queries/client";
import { keepLists, recallLists } from "@/lib/queries/kept";
import {
  noteExtension,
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
type AskedWindow = Window & {
  ottoStart?: Promise<Start | null>;
  // Set once the first line is here: the second (lib/api/seeds.ts StartLater).
  ottoLater?: Promise<StartLater | null>;
  ottoBack?: boolean;
};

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

// Whether the next page opened asks it again, and so brings every list by itself.
export const startIsDue = (): boolean => startedAt > 0 && Date.now() - startedAt >= AGAIN_MS;

// Before any page asks: what this browser kept shows first, and one request brings the rest. `again` is false in the
// studio, which is open without an account too. `back`: no page was opened, only looked at again (onBack).
export function startApp(pathname: string, again = true, back = false): void {
  const now = Date.now();
  const first = startedAt === 0;
  if (!first && (!again || now - startedAt < AGAIN_MS)) return;
  startedAt = now;
  const client = getQueryClient();
  if (first) recallLists(client);
  // Moving here from another page, this one's HTML was never read, so its script hasn't run.
  if (!first || !(window as AskedWindow).ottoStart) {
    (window as AskedWindow).ottoBack = back || undefined;
    const script = document.createElement("script");
    script.text = ASK_START;
    document.head.append(script);
  }
  const start = (window as AskedWindow).ottoStart ?? Promise.resolve(null);
  const seeds: ApiSeeds = { me: start.then((answer) => answer?.me ?? null) };
  for (const key of SEEDS) seeds[key] = start.then((answer) => answer?.seeds[key] ?? null);
  const later = start.then(() => (window as AskedWindow).ottoLater ?? null);
  seeds.laterMatches = later.then((answer) => answer?.matches ?? null);
  seeds.laterFacts = later.then((answer) => answer?.facts ?? null);
  seeds.laterHistory = later.then((answer) => answer?.history ?? null);
  plantSeeds(seeds, now, !first);
  if (first) loadMeFor(pathname);
  else void refreshMe();
  void start
    .then((answer) => {
      if (answer?.visit) noteOpened(answer.visit);
      const userId = answer?.me.user?.id;
      if (!userId) return;
      const extension = answer.seeds.extension as ExtensionConnectionResponse | null | undefined;
      if (extension) noteExtension(extension.connection !== null);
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
  if (!first) return;
  window.addEventListener("pagehide", () => {
    const userId = meSnapshot().me?.user?.id;
    if (userId) keepLists(client, userId);
  });
  for (const event of ["visibilitychange", "online"])
    window.addEventListener(event, onBack, { capture: true });
}

// The tab is looked at again, or the connection is back: the account, the resumes and each list gone old would ask for
// themselves. Heard first (capture), so one question answers them all.
function onBack(): void {
  if (document.visibilityState === "hidden" || !navigator.onLine || !signedInUserId()) return;
  const path = unprefixedPath(window.location.pathname);
  if (path === ROUTES.dashboard || path.startsWith(`${ROUTES.dashboard}/`))
    startApp(path, true, true);
}
