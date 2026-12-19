"use client";

import { useMe } from "@/components/account/use-me";

export function useSignedIn(): boolean {
  return useMe().user !== null;
}
