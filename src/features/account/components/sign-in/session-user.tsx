"use client";

import { useMe } from "../use-me";

export function useSessionUserId(): string | null {
  return useMe().me?.user?.id ?? null;
}
