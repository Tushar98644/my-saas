"use client";

import { CloudUpload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useFormat, useMessages } from "@/i18n/client";
import { countText } from "../count";

// Google sign-in reloads the page; this kind lets the review step greet the visitor once they're back.
export const GUEST_SAVE_KIND = "guest-save";

// Only once /api/me has said signed out, and never for a scan: there's nothing in it worth keeping.
export function showGuestSave(
  account: { user: unknown; loading: boolean },
  scanned: boolean,
): boolean {
  return !account.loading && account.user === null && !scanned;
}

export function GuestSave({ problems, onSave }: { problems: number; onSave: () => void }) {
  const t = useMessages("studio").review.guestSave;
  const format = useFormat();
  return (
    <div className="flex flex-col gap-3 rounded-xl bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-sm/6 font-medium text-ink">{t.title}</p>
        <p className="text-sm/6 text-pretty text-muted">
          {t.keep}
          {problems > 0 ? <> {countText(format, t.problems, problems)}</> : null}
        </p>
      </div>
      <Button onClick={onSave} className="self-start sm:self-auto">
        <CloudUpload />
        {t.button}
      </Button>
    </div>
  );
}
