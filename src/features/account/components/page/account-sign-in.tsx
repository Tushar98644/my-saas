"use client";

import { SignInForm } from "@/features/account/components/sign-in/sign-in-form";
import { upgradeOffer } from "@/features/account/components/upgrade/upgrade-offer";
import { useSignInWords } from "@/features/account/components/sign-in/use-sign-in-words";
import type { Me } from "@/features/account/components/use-me";
import { OttoNote } from "@/components/mascot/otto-note";
import { upgradeHref } from "@/components/site/routes";
import type { BillingInterval, PaidPlanId } from "@/config/plans";
import { useMessages } from "@/i18n/client";
import { SECTION_TITLE_CLASSES } from "@/components/marketing/section";
import { SignInCard } from "@/features/auth/components/sign-in-card";

export type AccountSignInProps = {
  billing: Me["billing"];
  plan: PaidPlanId | null;
  interval: BillingInterval | null;
  firstMonth: boolean;
  next: string | null;
  autoFocus: boolean;
  onSignedIn: () => void;
};

// data-sign-in lets the page drop its own heading and panel, so this reads like /login.
export function AccountSignIn({
  billing,
  plan,
  interval,
  firstMonth,
  next,
  autoFocus,
  onSignedIn,
}: AccountSignInProps) {
  const words = useMessages("account").view;
  const t = useSignInWords();
  const card =
    plan && billing.mode !== "disabled"
      ? upgradeOffer({
          current: "free",
          offer: billing.offer,
          picked: interval ?? "month",
          trial: billing.trial === true,
        }).cards.find((offered) => offered.plan === plan)
      : undefined;
  const title = card ? (card.trial ? t.upgrade.trial : t.upgrade.upgrade) : words.signIn;

  return (
    <div data-sign-in className="mx-auto flex w-full max-w-lg flex-col gap-8">
      <h1 className={SECTION_TITLE_CLASSES}>{title}</h1>
      <OttoNote live={false} message={card ? t.upgrade.otto : t.account} />
      <SignInCard>
        <SignInForm
          autoFocus={autoFocus}
          next={card ? upgradeHref(card.plan, card.interval, next, firstMonth) : undefined}
          onSignedIn={onSignedIn}
        />
      </SignInCard>
    </div>
  );
}
