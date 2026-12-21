"use client";

import { useMe } from "@/features/account/components/use-me";

export function useSignedIn(): boolean {
  return useMe().user !== null;
}
