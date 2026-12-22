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
  sessionHint,
  sessionHintOf,
  setSessionHint,
} from "./sign-in/session-hint";

export type Me = Pick<MeResponse, "user" | "usage" | "period" | "aiBudget" | "billing" | "auth">;

// `guessed`: a sales page found no session hint and took the visitor as signed out, unasked.
export type MeState = {
  status: "idle" | "loading" | "ready" | "error";
  me: Me | null;
  guessed?: boolean;
};

const SERVER_STATE: MeState = { status: "idle", me: null };
const GUESSED_SIGNED_OUT: MeState = { status: "ready", me: null, guessed: true };
// What /api/me tells everybody who is signed out, when the page carries it (features/account/lib/signed-out.ts).
const signedOut = () => (globalThis as { lightSignedOut?: Me }).lightSignedOut ?? null;
const LOADING: MeState = { status: "loading", me: null };

// Pages whose every account read copes with "signed out".
const SALES_PATHS: ReadonlySet<string> = new Set([
  // The job board's pages: most of their visitors have no account, and none of them costs a request here.
  ...Object.values(BOARD_PATHS),
  ROUTES.privacy,
  ROUTES.terms,
  ROUTES.refunds,
  ROUTES.acceptableUse,
  SEO_PATHS.jobMatch,
  // Not the tools themselves: their sign-in, upgrade and voice windows read the answer.
  SEO_PATHS.about,
  SEO_PATHS.freeTools,
]);
// In any language, and the board's page of one company or one city too.
function isSalesPath(pathname: string): boolean {
  const path = unprefixedPath(pathname);
  return (
    SALES_PATHS.has(path) ||
    path.startsWith(`${BOARD_PATHS.company}/`) ||
    path.startsWith(`${BOARD_PATHS.map}/`)
  );
}

let state: MeState = SERVER_STATE;
// Every patch bumps it: an answer asked for before a sign-in or sign-out is stale and is asked again.
let version = 0;
// The version the store's newest answer was asked at; once current, a stale answer needn't ask again.
let answered = -1;
let answeredAt = 0;
const RETRY_MS = 1_000;
// How old a Free account's answer may be when its tab comes back: the upgrade may have been paid for in another.
const PLAN_MS = 5 * 60_000;
// The last answer, kept in this browser: every page shows the person at once, and one younger than KEPT_MS isn't asked
// again (each ask is a function call and a Supabase read). Only while the hint cookie names the same person. A new shape
// of `Me` needs a new key.
const KEPT_KEY = "otto.me.1";
const KEPT_MS = 5 * 60_000;
// Always asked: signing in must not trust a session that may have ended, and people come back to the account page from
// Dodo, where they just changed the plan.
const NEVER_KEPT: ReadonlySet<string> = new Set([
  ROUTES.login,
  ROUTES.account,
  ROUTES.dashboardAccount,
]);
let inflight: { version: number; promise: Promise<void> } | null = null;

// A page with a question of its own about the account asks both at once: its next /api/me goes out this way
// (board/components/data/queries.ts), one request and one read in place of two.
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
    if (id === null) removeItem(KEPT_KEY);
    // An old tab still showing somebody else must not write them back.
    else if (sessionHint() === sessionHintOf(id))
      writeJsonItem(KEPT_KEY, { at: answeredAt, me: next.me });
  }
  for (const listener of listeners) listener();
}

// Another tab may have signed in, signed out or upgraded, or the connection may be back. The hint cookie is every tab's,
// so looking costs no request; asking happens only when it says something else than this tab does.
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
  // A guess stays up meanwhile, so the sign-in form never falls back to its skeleton.
  if (!state.me && !state.guessed) setState(LOADING);
  const promise: Promise<void> = askMe()
    // Once more after a moment: one lost answer would show a member as signed out until a reload.
    .catch(async () => {
      await new Promise((resolve) => setTimeout(resolve, RETRY_MS));
      return accountApi.me();
    })
    .then((res) => {
      if (asked !== version) return askAgain();
      answered = asked;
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
    })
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

// The dashboard layout already has what /api/me would answer. Browser only: the store is shared on the server.
export function seedMe(me: Me): void {
  if (state.me) return;
  answeredAt = Date.now();
  setState({ status: "ready", me });
}

function keptMe(): { at: number; me: Me } | null {
  const kept = readJsonItem(KEPT_KEY) as { at?: unknown; me?: Me } | null;
  if (!kept || typeof kept.at !== "number" || !kept.me?.user) return null;
  return sessionHintOf(kept.me.user.id) === sessionHint() ? { at: kept.at, me: kept.me } : null;
}

// The account is gone. The page still open keeps showing it until it is left.
export function forgetKeptMe(): void {
  clearSessionHint();
  removeItem(KEPT_KEY);
}

export function loadMeFor(pathname: string): void {
  const sales = isSalesPath(pathname);
  const kept =
    state.status === "idle" && !NEVER_KEPT.has(unprefixedPath(pathname)) ? keptMe() : null;
  if (kept) {
    answeredAt = kept.at;
    setState({ status: "ready", me: kept.me });
    // A time ahead of now is a clock that was moved back.
    const age = Date.now() - kept.at;
    if (age < 0 || age > KEPT_MS) void refreshMe();
    return;
  }
  if (state.status === "idle") {
    const out = hasSessionHint() || NEVER_KEPT.has(unprefixedPath(pathname)) ? null : signedOut();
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
  } else if (unprefixedPath(pathname) === ROUTES.login) {
    // The form shows at once; the answer brings the auth mode and an account for sign-in to patch.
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
  // A new person's kept answer holds only what the patch says: the next page asks for the rest.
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
    // A guess carried onto an app page holds only until the answer, which loadMeFor asks for.
    loading:
      snapshot.status === "idle" ||
      snapshot.status === "loading" ||
      (snapshot.guessed === true && !isSalesPath(pathname)),
    refresh: refreshMe,
  };
}

export function useMe() {
  const snapshot = useSyncExternalStore(subscribe, meSnapshot, () => SERVER_STATE);
  const pathname = usePathname();
  useEffect(() => loadMeFor(pathname), [pathname]);
  return viewOf(snapshot, pathname);
}
