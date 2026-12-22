"use client";

import { useMe } from "../use-me";

// The signed-in account's id: null while it is asked for, and after signing out.
export function useSessionUserId(): string | null {
  return useMe().me?.user?.id ?? null;
}
