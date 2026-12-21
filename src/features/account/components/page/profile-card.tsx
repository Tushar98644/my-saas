"use client";

import { LogOut, UserRound } from "lucide-react";
import { useState } from "react";
import { CardMark } from "@/features/account/components/card-mark";
import { useSignedOutNote } from "@/features/account/components/use-sign-in-words";
import { errorMessage } from "@/features/account/components/errors";
import { patchMe, refreshMe } from "@/features/account/components/use-me";
import { SiteButton } from "@/components/site/button";
import { Card, CardTitle } from "@/components/ui/card";
import { toast } from "@/components/ui/toast";
import { useMessages } from "@/i18n/client";
import type { Messages } from "@/i18n/messages";
import type { AuthMode, SessionUser } from "@/features/auth/lib/types";
import { signOutAndRelease } from "@/features/resume/lib/sync/use-cloud-sync";

export function signInMethod(words: Messages["account"]["profile"], mode: AuthMode): string {
  return mode === "supabase" ? words.google : words.code;
}

export function ProfileCard({ user, authMode }: { user: SessionUser; authMode: AuthMode }) {
  const words = useMessages("account").profile;
  const signedOutNote = useSignedOutNote();
  const [signingOut, setSigningOut] = useState(false);

  async function signOut() {
    setSigningOut(true);
    const signedOut = await signOutAndRelease(user.id).catch((error: unknown) => {
      setSigningOut(false);
      toast({ title: words.signOutFailed, description: errorMessage(error), variant: "error" });
      return null;
    });
    if (!signedOut) return;
    patchMe({ user: null, usage: null, period: null });
    toast({ title: words.signedOut, description: signedOutNote(signedOut.kept) });
    void refreshMe();
  }

  return (
    <Card id="profile" role="region" aria-labelledby="profile-title">
      <CardTitle as="h2" id="profile-title" className="flex items-center gap-3">
        <CardMark icon={UserRound} tone="forest" />
        {words.title}
      </CardTitle>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 flex-col gap-1">
          <p className="font-medium break-all text-ink">{user.email}</p>
          <p className="text-sm/6 text-muted">{signInMethod(words, authMode)}</p>
        </div>
        <SiteButton
          variant="ghost"
          onClick={() => void signOut()}
          loading={signingOut}
          className="w-full sm:w-auto"
        >
          <LogOut />
          {words.signOut}
        </SiteButton>
      </div>
    </Card>
  );
}
