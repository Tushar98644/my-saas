import type { z } from "zod";
import type { EmailUpdatesSchema } from "./validation";

// Each list has its own signed unsubscribe link: "updates", the opt-in optional emails (weekly matches, rare campaigns like the January push), and lists no longer sent (follow-up reminders, weekly jobs, tips, views, the career log check-in), whose links in emails already sent still work.
export const EMAIL_LISTS = ["reminders", "jobs", "tips", "views", "career", "updates"] as const;
export type EmailList = (typeof EMAIL_LISTS)[number];

export const TIP_EMAIL_KINDS = ["no_resume", "fixes_back", "trial_ended", "win_back"] as const;
export type TipEmailKind = (typeof TIP_EMAIL_KINDS)[number];

// One-time service notices: every account gets each once, whatever its email choices.
export const NOTICE_EMAIL_KINDS = ["processor_notice"] as const;
export type NoticeEmailKind = (typeof NOTICE_EMAIL_KINDS)[number];

export const EMAIL_LOG_KINDS = [...TIP_EMAIL_KINDS, ...NOTICE_EMAIL_KINDS] as const;

// The one-tap opt-in for optional emails (lib/notifications/updates.ts).
export type EmailUpdatesSource = "card" | "account";
export type EmailUpdates = {
  optedIn: boolean;
  // The dashboard card may ask: email works, not opted in, never closed.
  promptOpen: boolean;
  // Signed up in the last few days: the card waits for the first matches.
  newAccount: boolean;
};
export type EmailUpdatesBody = z.input<typeof EmailUpdatesSchema>;
export type EmailUpdatesResponse = { ok: true; emailAvailable: boolean } & EmailUpdates;
