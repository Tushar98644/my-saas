import { readJsonItem, removeItem, writeJsonItem } from "@/lib/browser-storage";
import { LOOKING_FOR_LIMITS, type LookingForChoice } from "@/features/jobs/lib/types";

type Role = LookingForChoice["role"];

export function alertRole(typed: string, saved: Role): Role {
  const title = typed.replace(/\s+/g, " ").trim().slice(0, LOOKING_FOR_LIMITS.titleChars).trim();
  if (!title) return saved && !saved.title ? saved : null;
  if (saved && saved.title.toLowerCase() === title.toLowerCase()) return saved;
  return { title, family: null, occupation: null };
}

const KEY = "board-alert";
const WAIT_MS = 60 * 60_000;

export const keepAlert = (choice: LookingForChoice, now = Date.now()) =>
  void writeJsonItem(KEY, { at: now, choice });

// Read once, and only for an hour. The server checks these like any other choices.
export function takeAlert(now = Date.now()): LookingForChoice | null {
  const kept = readJsonItem(KEY) as { at?: unknown; choice?: unknown } | null;
  removeItem(KEY);
  if (typeof kept?.at !== "number" || now - kept.at > WAIT_MS || now < kept.at) return null;
  const choice = kept.choice as LookingForChoice | null;
  return typeof choice?.role?.title === "string" ? choice : null;
}

// The sign-in form refuses a longer way back (account/next-path.ts).
const MAX_NEXT = 500;

export function alertReturn(href: string): string {
  const url = new URL(href);
  url.searchParams.set("alert", "1");
  const next = `${url.pathname}${url.search}`;
  return next.length <= MAX_NEXT ? next : `${url.pathname}?alert=1`;
}

export function isAlertReturn(next: string | string[] | undefined): boolean {
  if (typeof next !== "string" || !next.startsWith("/")) return false;
  return new URLSearchParams(next.split("?")[1] ?? "").get("alert") === "1";
}
