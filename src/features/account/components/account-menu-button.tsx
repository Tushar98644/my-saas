"use client";

import { CircleQuestionMark, CreditCard, LogOut, Settings } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { trialLeft } from "@/features/dashboard/components/plan-slip";
import { LazyFeedbackDialog } from "@/features/feedback/components/lazy-feedback-dialog";
import { accountSectionHref } from "@/features/onboarding/components/setup/links";
import { ROUTES } from "@/components/site/routes";
import { useNow } from "@/features/studio/components/use-now";
import { Menu } from "@/components/ui/menu";
import { toast } from "@/components/ui/toast";
import { isTrialing, nextPlan, PLANS } from "@/config/plans";
import { useFormat, useMessages } from "@/i18n/client";
import { fmt } from "@/i18n/format";
import type { Messages } from "@/i18n/messages";
import type { SessionUser } from "@/features/auth/lib/types";
import { AccountHeader } from "./account-header";
import { errorMessage } from "./errors";
import { patchMe, refreshMe, type Me } from "./use-me";
import { useSignedOutNote } from "./use-sign-in-words";

type Copy = Messages["accountMenu"];

const SETTINGS_HREF = `${ROUTES.dashboardAccount}?tab=preferences`;

export function planLine(user: SessionUser, t: Copy): string {
  if (user.plan === "free") return t.freePlan;
  return fmt(isTrialing(user) ? t.trialPlan : t.plan, { plan: PLANS[user.plan].name });
}

// Free and trial accounts see what the plan row can lead to, when that plan is on sale.
function planHint(user: SessionUser, me: Me | null, t: Copy): string | undefined {
  const next = nextPlan(user.plan);
  if (!me || !next || me.billing.offer[next].length === 0) return undefined;
  if (user.plan === "free") {
    return me.billing.trial === true ? fmt(t.tryPlan, { plan: PLANS[next].name }) : t.upgrade;
  }
  return isTrialing(user) ? t.upgrade : undefined;
}

// The sidebar's account row and the phone and studio avatar share this menu.
export function AccountMenuButton({
  user,
  me,
  align,
  triggerClassName,
  trigger,
}: {
  user: SessionUser;
  me: Me | null;
  align?: "start" | "end";
  triggerClassName: string;
  trigger: (state: { signingOut: boolean; plan: string }) => ReactNode;
}) {
  const t = useMessages("accountMenu");
  const router = useRouter();
  const format = useFormat();
  const now = useNow();
  const signedOutNote = useSignedOutNote();
  const [signingOut, setSigningOut] = useState(false);
  // Lives outside the menu, which drops its rows when it closes.
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const plan = planLine(user, t);

  async function signOut() {
    setSigningOut(true);
    // Also clears the account's backed-up resumes from this browser, for shared computers.
    // Loaded on the click: it carries the resume store and its sync, which a visitor never needs.
    const signedOut = await import("@/features/resume/lib/sync/use-cloud-sync")
      .then((m) => m.signOutAndRelease(user.id))
      .catch((error: unknown) => {
        toast({ title: t.signOutFailed, description: errorMessage(error), variant: "error" });
        return null;
      });
    setSigningOut(false);
    if (!signedOut) return;
    patchMe({ user: null, usage: null, period: null });
    toast({ title: t.signedOut, description: signedOutNote(signedOut.kept) });
    void refreshMe();
  }

  return (
    <>
      <Menu
        label={t.label}
        triggerLabel={fmt(t.trigger, { email: user.email })}
        triggerClassName={triggerClassName}
        trigger={trigger({ signingOut, plan })}
        align={align}
        compact
        className="w-64 animate-menu-in"
        header={
          <AccountHeader
            email={user.email}
            label={t.signedInAs}
            plan={plan}
            planNote={trialLeft(user, now, t, format)}
          />
        }
        items={[
          "separator",
          {
            label: t.settings,
            icon: Settings,
            onSelect: () => router.push(SETTINGS_HREF),
          },
          {
            label: t.billing,
            icon: CreditCard,
            hint: planHint(user, me, t),
            onSelect: () => router.push(accountSectionHref("plan")),
          },
          {
            label: t.help,
            icon: CircleQuestionMark,
            onSelect: () => setFeedbackOpen(true),
          },
          "separator",
          {
            label: signingOut ? t.signingOut : t.signOut,
            icon: LogOut,
            tone: "muted",
            disabled: signingOut,
            onSelect: () => void signOut(),
          },
        ]}
      />
      <LazyFeedbackDialog open={feedbackOpen} onOpenChange={setFeedbackOpen} />
    </>
  );
}
