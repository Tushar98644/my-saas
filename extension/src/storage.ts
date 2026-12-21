import type { ExtensionProfile } from "@/features/extension/lib/types";
import { chrome } from "./chrome";

// Everything Otto keeps in chrome.storage.local, under these keys only.
export type Stored = {
  token: string | null;
  tokenExpiresAt: number | null;
  profile: ExtensionProfile | null;
  profileAt: number | null;
  resumeId: string | null;
  collapsed: boolean;
  saveCount: number;
  // Mirrors the optional every-site permission, so open pages hear when it changes.
  allSites: boolean;
};

const KEYS: (keyof Stored)[] = [
  "token",
  "tokenExpiresAt",
  "profile",
  "profileAt",
  "resumeId",
  "collapsed",
  "saveCount",
  "allSites",
];

export async function readStored(): Promise<Stored> {
  const raw = await chrome.storage.local.get(KEYS);
  return {
    token: typeof raw.token === "string" ? raw.token : null,
    tokenExpiresAt: typeof raw.tokenExpiresAt === "number" ? raw.tokenExpiresAt : null,
    profile: (raw.profile as ExtensionProfile | undefined) ?? null,
    profileAt: typeof raw.profileAt === "number" ? raw.profileAt : null,
    resumeId: typeof raw.resumeId === "string" ? raw.resumeId : null,
    collapsed: raw.collapsed === true,
    saveCount: typeof raw.saveCount === "number" ? raw.saveCount : 0,
    allSites: raw.allSites === true,
  };
}

export function writeStored(patch: Partial<Stored>): Promise<void> {
  return chrome.storage.local.set(patch);
}

// One more job saved from the badge; the new total, which never leaves the device.
export async function countSave(): Promise<number> {
  const { saveCount } = await chrome.storage.local.get("saveCount");
  const next = (typeof saveCount === "number" ? saveCount : 0) + 1;
  await chrome.storage.local.set({ saveCount: next });
  return next;
}

export function clearAccount(): Promise<void> {
  return chrome.storage.local.remove([
    "token",
    "tokenExpiresAt",
    "profile",
    "profileAt",
    "resumeId",
  ]);
}

// The resume picked in the panel if it's still there, else the newest.
export function chosenResume(profile: ExtensionProfile | null, resumeId: string | null) {
  if (!profile) return null;
  return profile.resumes.find((resume) => resume.id === resumeId) ?? profile.resumes[0] ?? null;
}
