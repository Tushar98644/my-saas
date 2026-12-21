import type { Metadata } from "next";
import { Suspense } from "react";
import type { LoginVariant } from "@/features/account/components/login-heading";
import { SignInFormSkeleton } from "@/features/account/components/sign-in-form-skeleton";
import { SignInPage } from "@/features/board/components/sign-in-page";
import { ROUTES } from "@/components/site/routes";
import type { Messages } from "@/i18n/messages";
import { getLocalize, localizedMetadata } from "@/i18n/publish";
import { rich } from "@/i18n/rich";
import { getMessages } from "@/i18n/server";
import { trialOffered } from "@/features/billing/lib/intervals";
import { emailConfigured, mailPostalAddress } from "@/features/notifications/lib/email";
import { LoginForm } from "./login-form";

export type LoginMessages = Messages["login"];

export async function loginMetadata(): Promise<Metadata> {
  const { meta } = await getMessages("login");
  return localizedMetadata({
    title: meta.title,
    description: meta.description,
    path: ROUTES.login,
    noindex: true,
  });
}

// loginHeading() in this language; `trial`: the Pro trial is on offer.
export function loginTitle(
  t: LoginMessages["heading"],
  variant: Exclude<LoginVariant, "alert"> | null,
  trial: boolean,
): string {
  if (variant === "trial") return trial ? t.trial : t.upgrade;
  return variant ? t[variant] : t.signIn;
}

// The page in the board's look. Static: whether emails go out is read once, at build time.
export async function LoginScreen({ variant }: { variant: LoginVariant | null }) {
  const [t, words, signIn, href] = await Promise.all([
    getMessages("login"),
    getMessages("boardSignIn"),
    getMessages("signIn"),
    getLocalize(),
  ]);
  const alert = variant === "alert";
  const title = variant && !alert ? loginTitle(t.heading, variant, trialOffered()) : words.title;
  return (
    <SignInPage
      words={words}
      title={alert ? words.alertTitle : title}
      note={alert ? words.alertNote : words.note}
      form={
        <Suspense fallback={<SignInFormSkeleton />}>
          <LoginForm
            googleFailed={t.googleFailed}
            signingIn={t.signingIn}
            words={signIn}
            legal={{ terms: href(ROUTES.terms), privacy: href(ROUTES.privacy) }}
          />
        </Suspense>
      }
      emailsOn={emailConfigured() && mailPostalAddress() !== null}
      footer={rich(t.studio, { link: (chunk: string) => <a href={ROUTES.studio}>{chunk}</a> })}
    />
  );
}
