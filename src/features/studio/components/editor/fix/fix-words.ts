"use client";

import { useOtto } from "@/components/mascot/use-otto";
import { PLANS } from "@/config/plans";
import { useMe } from "@/features/account/components/use-me";
import { useFormat, useMessages } from "@/i18n/client";
import type { FixWords } from "./fix-text";

// The editor's words, the page's number and date format, and the account they speak about, for fix-text.ts.
export function useFixWords(): FixWords {
  const { me, user } = useMe();
  return {
    t: useMessages("studioEditor"),
    usage: useMessages("studio").usage,
    format: useFormat(),
    otto: useOtto(),
    account: {
      limit: me?.usage?.fix.limit ?? PLANS.free.limits.fix,
      signedIn: user !== null,
      period: me?.period ?? null,
      plan: user?.plan ?? null,
      trial: me?.billing.trial !== false,
    },
  };
}
