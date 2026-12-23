"use client";

import { useEffect, useMemo, useSyncExternalStore } from "react";
import { forgetKept } from "@/lib/queries/kept";
import { refreshMe, signedInUserId, useMe } from "@/features/account/components/use-me";
import { noteFirstResume } from "@/features/onboarding/components/setup/first-matches";
import { errorMessage } from "@/features/account/components/errors";
import { ROUTES } from "@/components/site/routes";
import { toast } from "@/components/ui/toast";
import { unprefixedPath } from "@/i18n/pages";
import { resetUser } from "@/lib/analytics/client";
import { api } from "@/lib/api/client";
import { browserStorage, removeItem } from "@/lib/browser-storage";
import { FIT_KEY } from "@/lib/queries/keys";
import { forgetMatches } from "@/lib/queries/matches-memory";
import {
  flushStudio,
  useStudioHydrated,
  useStudioStore,
} from "@/features/resume/lib/store/resume-store";
import { setVersionPlan } from "@/features/resume/lib/store/history";
import type { KnownResumes, ResumeList } from "./api-types";
import {
  cloudVersions,
  knownVersions,
  releaseBackedUp,
  startCloudSync,
  type Backup,
  type SyncApi,
} from "./cloud-sync";
import { createLedger } from "./ledger";
import { setOlderCopies } from "./older-copies";
import { createSyncSession } from "./sync-session";

const REREAD_AFTER_MS = 5 * 60_000;
// Coming back to a tab re-reads the account first, so an old tab can't overwrite newer edits: soon where resumes are
// edited, and on the app's pages, which only list them, along with everything else (dashboard/components/start.ts).
const REREAD_ON_RETURN_MS = 30_000;
const rereadOnReturn = () =>
  unprefixedPath(window.location.pathname).startsWith(ROUTES.dashboard)
    ? REREAD_AFTER_MS
    : REREAD_ON_RETURN_MS;
const RESTART_GAP_MS = 5 * 60_000;

let early: { known: KnownResumes; listed: Promise<ResumeList> } | null = null;

function sameKnown(a: KnownResumes, b: KnownResumes): boolean {
  const ids = Object.keys(a);
  return ids.length === Object.keys(b).length && ids.every((id) => a[id] === b[id]);
}

function knownOf(keep: (owner: string | undefined) => boolean): KnownResumes {
  const ledger = createLedger(browserStorage());
  return knownVersions(Object.values(useStudioStore.getState().resumes), (id) =>
    keep(ledger.ownerOf(id)),
  );
}

// /studio learns who is signed in from /api/me, so the account's list is asked for alongside it.
function listEarly(): void {
  if (early) return;
  const ledger = createLedger(browserStorage());
  const owners = new Set(
    Object.keys(useStudioStore.getState().resumes).map((id) => ledger.ownerOf(id)),
  );
  owners.delete(undefined);
  // None: most likely signed out. Several: which one is signed in is anyone's guess.
  const [owner] = owners;
  if (owners.size !== 1 || owner === undefined) return;
  // Picked as the account's first read will, so its answer can be used for it.
  const known = knownOf((of) => of === undefined || of === owner);
  const listed = api.listResumes(known);
  listed.catch(() => {});
  early = { known, listed };
}

const syncApi: SyncApi = {
  listResumes: (known) => {
    const taken = early;
    early = null;
    if (taken && known && sameKnown(taken.known, known)) {
      return taken.listed.catch(() => api.listResumes(known));
    }
    return api.listResumes(known);
  },
  putResume: (resume, options) => {
    // What the job list last said of the resume is no longer true.
    removeItem(FIT_KEY, "session");
    return api.putResume(resume, options);
  },
  getResume: (id) => api.getResume(id),
  deleteResume: (id) => api.deleteResume(id),
};

let restartedAt = 0;

const backupListeners = new Set<() => void>();

function backupChanged() {
  for (const listener of backupListeners) listener();
}

function subscribeBackup(listener: () => void) {
  backupListeners.add(listener);
  return () => {
    backupListeners.delete(listener);
  };
}

// A 401 while /api/me still has the same user (signed out and back in elsewhere): back up again.
function restartAfterExpiry(userId: string | null) {
  void refreshMe().then(() => {
    if (!userId || signedInUserId() !== userId) return;
    if (Date.now() - restartedAt < RESTART_GAP_MS) return;
    restartedAt = Date.now();
    session.acquire(userId);
    backupChanged();
  });
}

const session = createSyncSession(
  (userId) =>
    startCloudSync({
      userId,
      api: syncApi,
      store: useStudioStore,
      ledger: createLedger(browserStorage()),
      onSessionExpired: () => restartAfterExpiry(userId),
      onDeletedElsewhere: ({ wasActive }) => {
        if (!wasActive) return;
        toast({
          title: "Resume deleted on another device",
          description: "It's been removed here too, so your devices match.",
        });
      },
      onConflict: () =>
        toast({
          title: "Resume changed on two devices",
          description: "We kept both. The other copy is in its saved versions.",
        }),
      onBackupChange: backupChanged,
      onOlder: setOlderCopies,
      onFirstResume: (resume) => {
        if (userId) void noteFirstResume(userId, resume).catch(() => {});
      },
    }),
  REREAD_AFTER_MS,
);

// Brings a copy the browser only knew by name; false, with a word to the person, when it couldn't.
export async function bringCopy(id: string): Promise<boolean> {
  let error: unknown;
  const here = await (session.current()?.bring(id) ?? Promise.resolve(false)).catch(
    (caught: unknown) => {
      error = caught;
      return false;
    },
  );
  if (!here) toast({ title: errorMessage(error), variant: "error" });
  return here;
}

export function useBackup(resumeId: string | null): Backup {
  return useSyncExternalStore(
    subscribeBackup,
    () => (resumeId ? (session.current()?.backupOf(resumeId) ?? "local") : "local"),
    () => "local",
  );
}

const FIRST_READ_MAX_MS = 6_000;
let firstReadDone = false;
const firstReadListeners = new Set<() => void>();

function finishFirstRead() {
  if (firstReadDone) return;
  firstReadDone = true;
  for (const listener of firstReadListeners) listener();
}

function subscribeFirstRead(listener: () => void) {
  firstReadListeners.add(listener);
  return () => {
    firstReadListeners.delete(listener);
  };
}

// This browser holds resumes of this account and of nobody else.
function holdsOnly(userId: string): boolean {
  const ledger = createLedger(browserStorage());
  const owners = Object.keys(useStudioStore.getState().resumes).map((id) => ledger.ownerOf(id));
  return owners.includes(userId) && owners.every((of) => of === undefined || of === userId);
}

// serverUserId: a user the server already checked, so /api/me isn't waited for.
export function useFirstLoadPending(serverUserId?: string | null): boolean {
  const hydrated = useStudioHydrated();
  const { user, loading } = useMe();
  const readDone = useSyncExternalStore(
    subscribeFirstRead,
    () => firstReadDone,
    () => false,
  );
  const signedIn = user !== null || (loading && Boolean(serverUserId));
  const userId = user?.id ?? null;
  // Theirs from the last visit show at once; the first read then brings what changed elsewhere.
  const here = useMemo(() => hydrated && userId !== null && holdsOnly(userId), [hydrated, userId]);
  return !hydrated || (loading && !serverUserId) || (signedIn && !readDone && !here);
}

export function useCloudSync(signedInAs?: string): void {
  const hydrated = useStudioHydrated();
  const { me, user, loading } = useMe();
  const userId = user?.id ?? (loading ? (signedInAs ?? null) : null);
  const plan = user?.plan ?? null;
  // A visitor has Free's number.
  const versionPlan = me && !loading ? (plan ?? "free") : null;

  useEffect(() => setVersionPlan(versionPlan), [versionPlan]);

  useEffect(() => {
    if (!hydrated) return;
    if (loading && !signedInAs) listEarly();
    else if (!loading && !user) early = null;
  }, [hydrated, loading, signedInAs, user]);

  useEffect(() => {
    // Merging before localStorage has loaded would treat the user's resumes as missing.
    if (!hydrated) return;
    const sync = session.acquire(userId);
    backupChanged();
    let cap: ReturnType<typeof setTimeout> | undefined;
    if (userId && !firstReadDone) {
      cap = setTimeout(finishFirstRead, FIRST_READ_MAX_MS);
      void sync.firstLoad.finally(() => {
        clearTimeout(cap);
        finishFirstRead();
      });
    }

    // The session can restart after a 401, so these always reach the current one.
    const onOnline = () => void session.current()?.flush();
    const onPageHide = () => session.current()?.leave();
    const onVisibilityChange = () => {
      if (document.visibilityState === "hidden") session.current()?.leave();
      else void session.current()?.refresh(rereadOnReturn());
    };
    window.addEventListener("online", onOnline);
    window.addEventListener("pagehide", onPageHide);
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("pagehide", onPageHide);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      clearTimeout(cap);
    };
  }, [hydrated, userId]);

  // An upgrade gives refused resumes another try without a reload.
  useEffect(() => {
    if (plan) session.current()?.retryRefused();
  }, [plan]);
}

export function flushCloudSync(timeoutMs = 3_000): Promise<void> {
  const sync = session.current();
  if (!sync) return Promise.resolve();
  return new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, timeoutMs);
    void sync.flush().finally(() => {
      clearTimeout(timer);
      resolve();
    });
  });
}

export async function signOutAndRelease(userId: string): Promise<{ kept: number }> {
  await flushCloudSync();
  const known = knownOf((owner) => owner === userId);
  const cloud = await api.listResumes(known).then(
    (listed) => cloudVersions(listed, known),
    () => new Map<string, number>(),
  );
  await api.logout();
  resetUser();
  forgetMatches();
  forgetKept();
  try {
    if (!useStudioStore.persist.hasHydrated()) await useStudioStore.persist.rehydrate();
    session.end();
    backupChanged();
    const ledger = createLedger(browserStorage());
    const { kept } = releaseBackedUp({ userId, store: useStudioStore, ledger, cloud });
    // Trash lives only in this browser, so the next person could restore it.
    useStudioStore.getState().emptyTrash();
    // Saved now, not after the usual pause, so the next person here finds them gone.
    flushStudio();
    return { kept: kept.length };
  } catch {
    return { kept: 0 };
  }
}
