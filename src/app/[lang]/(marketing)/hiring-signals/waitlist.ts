import { FEEDBACK_LIMITS, type FeedbackRequestBody } from "@/features/feedback/lib/types";

// No waitlist table yet: sign-ups go to /api/feedback as ideas whose first line is this tag.
export const WAITLIST_TAG = "[hiring-signals-waitlist]";

export const WAITLIST_FEATURES = ["filters", "alerts", "csv"] as const;
export type WaitlistFeature = (typeof WAITLIST_FEATURES)[number];

export const WAITLIST_LIMITS = { emailChars: 254, noteChars: 500 } as const;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isWaitlistEmail(value: string): boolean {
  const email = value.trim();
  return email.length <= WAITLIST_LIMITS.emailChars && EMAIL.test(email);
}

export function waitlistRequest(input: {
  email: string;
  features: readonly WaitlistFeature[];
  note: string;
  pagePath: string;
}): FeedbackRequestBody {
  const lines = [
    WAITLIST_TAG,
    `email: ${input.email.trim()}`,
    `wants: ${input.features.length > 0 ? input.features.join(", ") : "none picked"}`,
    `note: ${input.note.trim().slice(0, WAITLIST_LIMITS.noteChars) || "-"}`,
  ];
  return {
    kind: "idea",
    message: lines.join("\n").slice(0, FEEDBACK_LIMITS.maxChars),
    pagePath: input.pagePath,
  };
}
