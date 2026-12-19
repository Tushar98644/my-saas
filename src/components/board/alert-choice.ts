import { LOOKING_FOR_LIMITS, type LookingForChoice } from "@/lib/job-feed/types";

// What a job alert saves, and how its choices wait on this device while the person signs in.

type Role = LookingForChoice["role"];

// The role the typed words mean: the saved one while its name is unchanged, else the words themselves (the matching
// reads them as it reads a job's title). An empty box keeps a saved kind of work that has no title.
export function alertRole(typed: string, saved: Role): Role {
  const title = typed.replace(/\s+/g, " ").trim().slice(0, LOOKING_FOR_LIMITS.titleChars).trim();
  if (!title) return saved && !saved.title ? saved : null;
  if (saved && saved.title.toLowerCase() === title.toLowerCase()) return saved;
  return { title, family: null, occupation: null };
}

const KEY = "board-alert";
const WAIT_MS = 60 * 60_000;

export function keepAlert(choice: LookingForChoice, now = Date.now()): void {
  try {
    window.localStorage.setItem(KEY, JSON.stringify({ at: now, choice }));
  } catch {}
}

// The choices made before signing in, once, and only for an hour. The server checks them like any others.
export function takeAlert(now = Date.now()): LookingForChoice | null {
  try {
    const raw = window.localStorage.getItem(KEY);
    window.localStorage.removeItem(KEY);
    const kept = JSON.parse(raw ?? "null") as { at?: unknown; choice?: unknown } | null;
    if (typeof kept?.at !== "number" || now - kept.at > WAIT_MS || now < kept.at) return null;
    const choice = kept.choice as LookingForChoice | null;
    return typeof choice?.role?.title === "string" ? choice : null;
  } catch {
    return null;
  }
}

// The sign-in form refuses a longer way back (account/next-path.ts).
const MAX_NEXT = 500;

// Back to this search after signing in; ?alert=1 opens the alert there.
export function alertReturn(href: string): string {
  const url = new URL(href);
  url.searchParams.set("alert", "1");
  const next = `${url.pathname}${url.search}`;
  return next.length <= MAX_NEXT ? next : `${url.pathname}?alert=1`;
}

// Whether a sign-in page's ?next= comes from the alert form.
export function isAlertReturn(next: string | string[] | undefined): boolean {
  if (typeof next !== "string" || !next.startsWith("/")) return false;
  return new URLSearchParams(next.split("?")[1] ?? "").get("alert") === "1";
}
