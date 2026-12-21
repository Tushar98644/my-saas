"use client";

import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type {
  EmailUpdates,
  EmailUpdatesBody,
  EmailUpdatesResponse,
} from "@/features/notifications/lib/types";
import { getQueryClient, useAppQueryClient } from "@/lib/queries/client";

export type EmailUpdatesData = EmailUpdates & { emailAvailable: boolean };

const emailUpdatesKey = (userId: string) => ["email-updates", userId] as const;

function dataOf(res: EmailUpdatesResponse): EmailUpdatesData {
  return {
    optedIn: res.optedIn,
    promptOpen: res.promptOpen,
    newAccount: res.newAccount,
    emailAvailable: res.emailAvailable,
  };
}

export function useEmailUpdates(userId: string | null, enabled = true) {
  const client = useAppQueryClient();
  return useQuery(
    {
      queryKey: emailUpdatesKey(userId ?? ""),
      queryFn: async (): Promise<EmailUpdatesData> => dataOf(await api.emailUpdates()),
      staleTime: 5 * 60_000,
      enabled: enabled && userId !== null,
    },
    client,
  );
}

// What the server will answer, so the card goes and the switch moves the moment they're pressed.
export function expectedUpdates(
  before: EmailUpdatesData,
  change: EmailUpdatesBody,
): EmailUpdatesData {
  if ("closePrompt" in change) return { ...before, promptOpen: false };
  return { ...before, optedIn: change.optIn, promptOpen: false };
}

let queue: Promise<unknown> = Promise.resolve();

// Shown at once, saved in order, and put back if the save fails.
export function saveEmailUpdates(
  userId: string,
  change: EmailUpdatesBody,
): Promise<EmailUpdatesData> {
  const client = getQueryClient();
  const key = emailUpdatesKey(userId);
  const before = client.getQueryData<EmailUpdatesData>(key);
  if (before) client.setQueryData<EmailUpdatesData>(key, expectedUpdates(before, change));
  const saved = queue.then(async () => {
    try {
      const next = dataOf(await api.saveEmailUpdates(change));
      client.setQueryData(key, next);
      return next;
    } catch (error) {
      if (before) client.setQueryData(key, before);
      throw error;
    }
  });
  queue = saved.catch(() => undefined);
  return saved;
}
