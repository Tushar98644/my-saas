"use client";

import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { flushBeacon, track } from "@/lib/analytics/client";
import { api } from "@/lib/api/client";
import type { AuthMode } from "@/features/auth/lib/types";
import { errorMessage } from "../errors";
import type { SignInWords } from "./use-sign-in-words";
import { useMe } from "../use-me";

export type GoogleSignInProps = {
  words: Pick<SignInWords, "google" | "googleOff">;
  next?: string;
  disabled?: boolean;
  onError: (message: string) => void;
  // Called just before the browser leaves for Google, so the page can keep what it was about to do.
  onRedirect?: () => void;
};

export function googleUnavailable(mode: AuthMode | undefined): boolean {
  return mode === "dev" || mode === "off";
}

// Why Google is off is a note for whoever runs the code. On the live site the button is left out instead.
export function googleHidden(mode: AuthMode | undefined): boolean {
  return process.env.NODE_ENV === "production" && googleUnavailable(mode);
}

export function GoogleSignIn({
  words,
  next,
  disabled = false,
  onError,
  onRedirect,
}: GoogleSignInProps) {
  const [pending, setPending] = useState(false);
  const mode = useMe().me?.auth.mode;
  const unavailable = googleUnavailable(mode);

  // Back from Google restores this page from bfcache, spinner and all.
  useEffect(() => {
    const reset = (event: PageTransitionEvent) => {
      if (event.persisted) setPending(false);
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  async function start() {
    if (pending) return;
    setPending(true);
    try {
      const { url } = await api.googleSignIn(
        next ?? `${window.location.pathname}${window.location.search}`,
      );
      onRedirect?.();
      track("signup_started", { method: "google" });
      flushBeacon();
      window.location.assign(url);
    } catch (failure) {
      setPending(false);
      onError(errorMessage(failure));
    }
  }

  if (googleHidden(mode)) return null;

  const button = (
    <Button
      loading={pending}
      disabled={disabled || unavailable}
      aria-describedby={unavailable ? "google-unavailable" : undefined}
      onClick={() => void start()}
      className="w-full"
    >
      {/* Google's mark goes on white; Button's spinner hides only bare icons, so the disc is dropped here. */}
      {pending ? null : (
        <span className="grid size-5 place-items-center rounded-full bg-surface" aria-hidden="true">
          <GoogleMark />
        </span>
      )}
      {words.google}
    </Button>
  );
  if (!unavailable) return button;
  return (
    <div className="flex flex-col gap-1.5">
      {button}
      <p id="google-unavailable" className="text-xs text-subtle">
        {words.googleOff}
      </p>
    </div>
  );
}

function GoogleMark() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" className="size-3.5">
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}
