"use client";

import { useLayoutEffect } from "react";
import { trackingRefused } from "@/lib/analytics/privacy";
import { captureSignupSource } from "@/lib/analytics/signup-source";

// Where a visitor first came from, kept for the signup (src/lib/analytics/signup-source.ts). A layout effect,
// so it reads the address before ReferralTracker and Analytics take ?ref= and the email tags off it.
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
