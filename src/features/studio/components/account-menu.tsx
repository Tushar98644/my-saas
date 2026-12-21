"use client";

import { LogIn, UserRound } from "lucide-react";
import { AccountMenuButton } from "@/features/account/components/account-menu-button";
import { useMe } from "@/features/account/components/use-me";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Spinner } from "@/components/ui/spinner";
import { useMessages } from "@/i18n/client";

export type AccountMenuProps = {
  onSignIn: () => void;
};

// The studio's top bar and the dashboard's phone bar; both layouts send accountMenu.
export function AccountMenu({ onSignIn }: AccountMenuProps) {
  const { user, me, loading } = useMe();
  const t = useMessages("accountMenu");

  if (!user) {
    if (loading) return <Skeleton className="h-11 w-24 shrink-0 rounded-lg" />;
    return (
      <Button variant="secondary" onClick={onSignIn} className="shrink-0">
        <LogIn />
        {t.signIn}
      </Button>
    );
  }

  return (
    <AccountMenuButton
      user={user}
      me={me}
      align="end"
      triggerClassName="flex size-11 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-ink/6 aria-expanded:bg-ink/6"
      trigger={({ signingOut }) =>
        signingOut ? (
          <Spinner className="text-muted" />
        ) : (
          <span
            aria-hidden
            className="flex size-9 items-center justify-center rounded-full bg-(--paint-blue-soft) text-sm font-medium text-(--paint-blue-ink)"
          >
            {user.email.trim().charAt(0).toUpperCase() || <UserRound className="size-4" />}
          </span>
        )
      }
    />
  );
}
