"use client";

import type { Me } from "@/features/account/components/use-me";
import { ExtensionCard } from "@/features/extension/components/extension-card";
import type { SessionUser } from "@/features/auth/lib/types";
import { DeleteAccountCard } from "./delete-account-card";
import { ProfileCard } from "./profile-card";
import { YourDataCard } from "./your-data-card";

export function ProfileTab({ me, user }: { me: Me; user: SessionUser }) {
  // A held subscription can still charge once the card is fixed, so deleting cancels it too.
  const billed = user.plan !== "free" || me.billing.paymentIssue === true;
  return (
    <div className="flex flex-col gap-4">
      <ProfileCard user={user} authMode={me.auth.mode} />
      <ExtensionCard />
      <YourDataCard />
      <DeleteAccountCard isPro={billed} />
    </div>
  );
}
