"use client";

import { useQuery } from "@tanstack/react-query";
import { useSessionUserId } from "@/features/account/components/sign-in/session-user";
import { getQueryClient, useAppQueryClient } from "@/lib/queries/client";
import { EXTENSION_CONNECTION } from "@/lib/queries/keys";
import { extensionConnectionQuery, noteExtension } from "@/lib/queries/options";

export type ExtensionStatus = "loading" | "connected" | "missing" | "error";

// Otto for Chrome's link to this account, as the server knows it: null when there is none.
export function useExtensionConnection() {
  const userId = useSessionUserId();
  const client = useAppQueryClient();
  return useQuery({ ...extensionConnectionQuery(userId ?? ""), enabled: userId !== null }, client);
}

export function useExtensionStatus(): ExtensionStatus {
  const { data, isError } = useExtensionConnection();
  if (data !== undefined) return data ? "connected" : "missing";
  return isError ? "error" : "loading";
}

export function forgetExtensionStatus(): void {
  noteExtension(true);
  void getQueryClient().invalidateQueries({ queryKey: EXTENSION_CONNECTION });
}

export function extensionDisconnected(): void {
  getQueryClient().setQueriesData({ queryKey: EXTENSION_CONNECTION }, null);
}
