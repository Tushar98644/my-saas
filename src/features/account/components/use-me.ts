"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore } from "react";
import { ROUTES } from "@/components/site/routes";
import { unprefixedPath } from "@/i18n/pages";
import { BOARD_PATHS, SEO_PATHS } from "@/content/paths";
import { accountApi } from "@/lib/api/account";
import { readJsonItem, removeItem, writeJsonItem } from "@/lib/browser-storage";
import type { PlanId } from "@/config/plans";
import type { MeResponse } from "@/lib/api/types";
import {
  clearSessionHint,
  hasSessionHint,
  KEPT_ME_KEY,
  sessionHint,
  sessionHintOf,
  setSessionHint,
} from "./sign-in/session-hint";

export type Me = Pick<MeResponse, "user" | "usage" | "period" | "aiBudget" | "billing" | "auth">;

export type MeState = {
  status: "idle" | "loading" | "ready" | "error";
  me: Me | null;
  guessed?: boolean;
};

const SERVER_STATE: MeState = { status: "idle", me: null };
const GUESSED_SIGNED_OUT: MeState = { status: "ready", me: null, guessed: true };
const signedOut = () => (globalThis as { lightSignedOut?: Me }).lightSignedOut ?? null;
const LOADING: MeState = { status: "loading", me: null };

const SALES_PATHS: ReadonlySet<string> = new Set([
  ...Object.values(BOARD_PATHS),
  ROUTES.privacy,
  ROUTES.terms,
  ROUTES.refunds,
  ROUTES.acceptableUse,
  SEO_PATHS.jobMatch,
  SEO_PATHS.about,
  SEO_PATHS.freeTools,
]);
function isSalesPath(pathname: string): boolean {
  const path = unprefixedPath(pathname);
  return (
    SALES_PATHS.has(path) ||
    path.startsWith(`${BOARD_PATHS.company}/`) ||
    path.startsWith(`${BOARD_PATHS.map}/`)
  );
}

let state: MeState = SERVER_STATE;
let version = 0;
let answered = -1;
let answeredAt = 0;
const RETRY_MS = 1_000;
const PLAN_MS = 5 * 60_000;
// What is kept is used only while the hint cookie names the same person.
const KEPT_MS = 5 * 60_000;
// Kept data shows here at once but is always asked again: people return from Dodo with a new plan.
const ACCOUNT_PATHS: ReadonlySet<string> = new Set([ROUTES.account, ROUTES.dashboardAccount]);
// Signing in must not trust an ended session.
const NEVER_KEPT: ReadonlySet<string> = new Set([ROUTES.login, ...ACCOUNT_PATHS]);
let inflight: { version: number; promise: Promise<void> } | null = null;

let askOnce: (() => Promise<MeResponse>) | null = null;
export function askMeWith(ask: (() => Promise<MeResponse>) | null): void {
  askOnce = ask;
}
function askMe(): Promise<MeResponse> {
  const ask = askOnce;
  askOnce = null;
  return ask ? ask().catch(() => accountApi.me()) : accountApi.me();
}
const listeners = new Set<() => void>();

function setState(next: MeState) {
  const was = state.me?.user?.id ?? null;
  state = next;
  if (next.me) {
    const id = next.me.user?.id ?? null;
    if (id === null) clearSessionHint();
    else if (id !== was) setSessionHint(id);
    if (id === null) removeItem(KEPT_ME_KEY);
    else if (sessionHint() === sessionHintOf(id))
      writeJsonItem(KEPT_ME_KEY, { at: answeredAt, me: next.me });
  }
  for (const listener of listeners) listener();
}

function lookAgain() {
  if (document.visibilityState === "hidden" || state.status === "loading") return;
  const user = state.me?.user ?? null;
  const changed =
    state.status !== "idle" && (user ? sessionHintOf(user.id) : null) !== sessionHint();
  const paid = user?.plan === "free" && Date.now() - answeredAt > PLAN_MS;
  if (changed || paid || (state.status === "error" && !state.me)) void refreshMe();
}

function subscribe(listener: () => void) {
  if (listeners.size === 0 && typeof document !== "undefined") {
    document.addEventListener("visibilitychange", lookAgain);
    window.addEventListener("online", lookAgain);
  }
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
    if (listeners.size > 0 || typeof document === "undefined") return;
    document.removeEventListener("visibilitychange", lookAgain);
    window.removeEventListener("online", lookAgain);
  };
}

export function refreshMe(): Promise<void> {
  if (inflight?.version === version) return inflight.promise;
  const asked = version;
  if (!state.me && !state.guessed) setState(LOADING);
  const promise: Promise<void> = askMe()
    // Once more after a moment: one lost answer would show a member as signed out until a reload.
    .catch(async () => {
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
      return accountApi.me();
    })
    .then((res) => (asked === version ? accept(res) : askAgain()))
    .catch(() => {
      if (asked !== version) return askAgain();
      setState({ status: "error", me: state.me });
    })
    .finally(() => {
      if (inflight?.promise === promise) inflight = null;
    });
  inflight = { version: asked, promise };
  return promise;
}

function askAgain(): Promise<void> | undefined {
  return answered === version ? undefined : refreshMe();
}

// Signed out by hand in this tab, not by a session that ended.
let left = false;
export const hasLeft = (): boolean => left;

function accept(res: Me): void {
  if (res.user) left = false;
  answered = version;
  answeredAt = Date.now();
  if (res.user) setSessionHint(res.user.id);
  setState({
    status: "ready",
    me: {
      user: res.user,
      usage: res.usage,
      period: res.period ?? null,
      aiBudget: res.aiBudget ?? null,
      billing: res.billing,
      auth: res.auth,
    },
  });
}

// The answer to a sign-in code carries the account, so nothing more is asked.
export function setMe(me: Me): void {
  version += 1;
  accept(me);
}

function keptMe(): { at: number; me: Me } | null {
  const kept = readJsonItem(KEPT_ME_KEY) as { at?: unknown; me?: Me } | null;
  if (!kept || typeof kept.at !== "number" || !kept.me?.user) return null;
  return sessionHintOf(kept.me.user.id) === sessionHint() ? { at: kept.at, me: kept.me } : null;
}

export function forgetKeptMe(): void {
  clearSessionHint();
  removeItem(KEPT_ME_KEY);
}

export function loadMeFor(pathname: string): void {
  const sales = isSalesPath(pathname);
  const path = unprefixedPath(pathname);
  const account = ACCOUNT_PATHS.has(path);
  // An address with a question (back from paying, an upgrade link) acts on the plan, so it waits.
  const trusted = account ? location.search === "" : !NEVER_KEPT.has(path);
  const kept = state.status === "idle" && trusted ? keptMe() : null;
  if (kept) {
    answeredAt = kept.at;
    setState({ status: "ready", me: kept.me });
    const age = Date.now() - kept.at;
    if (account || age < 0 || age > KEPT_MS) void refreshMe();
    return;
  }
  if (state.status === "idle") {
    const out = hasSessionHint() || NEVER_KEPT.has(path) ? null : signedOut();
    if (out) {
      setState({ status: "ready", me: out });
      return;
    }
    if (!sales || hasSessionHint()) {
      void refreshMe();
      return;
    }
    setState(GUESSED_SIGNED_OUT);
  } else if (state.status === "error" && !state.me) {
    void refreshMe();
    return;
  }
  if (!state.guessed) return;
  if (!sales) {
    setState(LOADING);
    void refreshMe();
  } else if (path === ROUTES.login) {
    void refreshMe();
  }
}

export function signedInUserId(): string | null {
  return state.me?.user?.id ?? null;
}

export function subscribeToMe(listener: () => void): () => void {
  return subscribe(listener);
}

export async function currentPlan(): Promise<PlanId | null> {
  if (!state.me) await refreshMe();
  if (!state.me) return null;
  return state.me.user?.plan ?? "free";
}

export function patchMe(patch: Partial<Me>) {
  version += 1;
  if (patch.user === null) left = true;
  if (patch.user !== undefined && patch.user?.id !== state.me?.user?.id) answeredAt = 0;
  if (state.me) setState({ status: state.status, me: { ...state.me, ...patch } });
}

export function meSnapshot(): MeState {
  return state;
}

function viewOf(snapshot: MeState, pathname: string) {
  return {
    me: snapshot.me,
    user: snapshot.me?.user ?? null,
    loading:
      snapshot.status === "idle" ||
      snapshot.status === "loading" ||
      (snapshot.guessed === true && !isSalesPath(pathname)),
    failed: snapshot.status === "error",
    refresh: refreshMe,
  };
}

export function useMe() {
  const snapshot = useSyncExternalStore(subscribe, meSnapshot, () => SERVER_STATE);
  const pathname = usePathname();
  useEffect(() => loadMeFor(pathname), [pathname]);
  return viewOf(snapshot, pathname);
}
