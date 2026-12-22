import { isServer, QueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { signedInUserId, subscribeToMe } from "@/features/account/components/use-me";
import { isApiError } from "@/lib/api/client";

const MINUTE = 60_000;

export function shouldRetry(failureCount: number, error: unknown): boolean {
  if (failureCount >= 1) return false;
  return !isApiError(error) || error.code === "network_error" || error.status >= 500;
}

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: MINUTE,
        gcTime: 30 * MINUTE,
        retry: shouldRetry,
        refetchOnWindowFocus: false,
        // Offline, a question fails and says so: paused, it would only ever show its placeholders.
        networkMode: "always",
        refetchOnReconnect: true,
      },
      mutations: { networkMode: "always" },
    },
  });
}

// On the window, not in this module: each light page's script has a copy of the module, and they share one document.
const shared = globalThis as { ottoQueries?: QueryClient };

// A module-level client on the server would outlive the request and collect every visitor's keys.
export function getQueryClient(): QueryClient {
  if (isServer) return makeQueryClient();
  if (!shared.ottoQueries) {
    const client = makeQueryClient();
    // What a provider would do: from here the client hears that the connection or the tab is back.
    client.mount();
    clearOnAccountChange(client);
    shared.ottoQueries = client;
  }
  return shared.ottoQueries;
}

export function useAppQueryClient(): QueryClient {
  const [client] = useState(getQueryClient);
  return client;
}

function clearOnAccountChange(client: QueryClient) {
  let last = signedInUserId();
  subscribeToMe(() => {
    const current = signedInUserId();
    if (last !== null && current !== last) client.clear();
    last = current;
  });
}
