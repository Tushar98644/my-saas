"use client";

import { openView } from "@/features/dashboard/components/open-view";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useMe } from "@/features/account/components/use-me";
import { ROUTES } from "@/components/site/routes";
import { toast } from "@/components/ui/toast";
import { unprefixedPath } from "@/i18n/pages";
import { track } from "@/lib/analytics/client";
import {
  firstMatchesCanOpenNow,
  markFirstMatchesOpened,
  useFirstMatchesPending,
} from "./first-matches";

export type FirstMatchesNote = { title: string; body: string; action: string };

const NOTE_MS = 30_000;
const noted = new Set<string>();

// The first resume of an account's own goes straight on to its matches. In the studio (note given),
// a sign-in an action asked for isn't cut short: a note offers the matches, and the next dashboard visit opens them.
export function FirstMatchesRedirect({
  userId: known = null,
  note,
}: {
  userId?: string | null;
  note?: FirstMatchesNote;
}) {
  const { user } = useMe();
  const userId = user?.id ?? known;
  const pending = useFirstMatchesPending(userId);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!userId || !pending) return;
    const open = (auto: boolean) => {
      markFirstMatchesOpened(userId);
      track("jobs_opened", { from: "first_resume", auto });
      if (!openView(ROUTES.dashboardJobs)) router.push(ROUTES.dashboardJobs);
    };
    if (unprefixedPath(pathname) === ROUTES.dashboardJobs) {
      markFirstMatchesOpened(userId);
      return;
    }
    if (!note || firstMatchesCanOpenNow()) {
      open(true);
      return;
    }
    if (noted.has(userId)) return;
    noted.add(userId);
    toast({
      title: note.title,
      description: note.body,
      durationMs: NOTE_MS,
      action: { label: note.action, onAction: () => open(false) },
    });
  }, [userId, pending, pathname, router, note]);

  return null;
}
