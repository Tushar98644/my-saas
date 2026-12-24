"use client";

import { useLayoutEffect } from "react";
import { trackingRefused } from "@/lib/analytics/privacy";
import { captureSignupSource } from "@/lib/analytics/signup-source";

// A layout effect, so it reads the address before ReferralTracker and Analytics clean it.
export function SignupSourceTracker() {
  useLayoutEffect(() => {
    try {
      const legacyDnt = (window as Window & { doNotTrack?: string | null }).doNotTrack;
      captureSignupSource(document, window.location.href, trackingRefused(navigator, legacyDnt));
    } catch {
      // Cookies can be refused; the signup just has no source.
    }
  }, []);
  return null;
}
