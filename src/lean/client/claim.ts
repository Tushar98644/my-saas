// Loaded by the shared script only while an invite is pending and the visitor looks signed in: claims the
// referral and says how it went, as referral-tracker.tsx and its toast do on App Router pages.
import { fmt } from "@/i18n/fmt";
import type { ReferralClaimResponse } from "@/lib/api/types";
import { REFERRAL_BONUS, type ReferralClaimOutcome } from "@/lib/referrals/referrals";

type ReferralWords = {
  rewardedTitle: string;
  rewarded: string;
  pendingTitle: string;
  pending: string;
};

// common.referral in each language, written in by the build.
declare const __LEAN_REFERRAL__: Record<string, ReferralWords>;

const EXTRAS = { fix: REFERRAL_BONUS.fix, tailor: REFERRAL_BONUS.tailor };
const TOAST_MS = 8000;

function toast(title: string, description: string): void {
  const box = document.createElement("div");
  box.className = "ts";
  box.setAttribute("role", "status");
  const heading = document.createElement("b");
  heading.textContent = title;
  const text = document.createElement("p");
  text.textContent = description;
  box.append(heading, text);
  document.body.append(box);
  setTimeout(() => box.remove(), TOAST_MS);
}

export function announce(outcome: ReferralClaimOutcome, words: ReferralWords): void {
  if (outcome === "rewarded") toast(words.rewardedTitle, fmt(words.rewarded, EXTRAS));
  else if (outcome === "pending") toast(words.pendingTitle, fmt(words.pending, EXTRAS));
}

export async function claimReferral(): Promise<void> {
  const words = __LEAN_REFERRAL__[document.documentElement.lang] ?? __LEAN_REFERRAL__.en;
  try {
    // accountApi.claimReferral without its client: that module reaches the app's cache helpers and React.
    const response = await fetch("/api/referrals/claim", {
      method: "POST",
      credentials: "same-origin",
      headers: { "content-type": "application/json" },
      body: "{}",
    });
    if (!response.ok) return;
    const { outcome } = (await response.json()) as ReferralClaimResponse;
    if (words) announce(outcome, words);
  } catch {
    // Signed out after all, or offline: the cookie stays and the next page tries again.
  }
}
