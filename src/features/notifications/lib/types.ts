import type { z } from "zod";
import type { EmailUpdatesSchema } from "./validation";

// Lists no longer sent stay here: the unsubscribe links in old emails still work.
export const EMAIL_LISTS = ["reminders", "jobs", "tips", "views", "career", "updates"] as const;
export type EmailList = (typeof EMAIL_LISTS)[number];

export const NOTICE_EMAIL_KINDS = ["processor_notice"] as const;
export type NoticeEmailKind = (typeof NOTICE_EMAIL_KINDS)[number];

export type EmailUpdates = {
  optedIn: boolean;
  promptOpen: boolean;
  newAccount: boolean;
};
export type EmailUpdatesBody = z.input<typeof EmailUpdatesSchema>;
export type EmailUpdatesResponse = { ok: true; emailAvailable: boolean } & EmailUpdates;
