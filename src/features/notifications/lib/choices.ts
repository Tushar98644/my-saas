import { userSettings } from "@/db/schema";
import { saveSettings } from "@/features/account/lib/settings";
import type { EmailList } from "./types";
import { stopEmailUpdates } from "./updates";

// The lists of emails no longer sent keep their choice, so links in emails already sent still work and an opt-out is never lost.
const OLD_LISTS = {
  reminders: { emailReminders: false },
  career: { careerEmails: false },
  jobs: { jobEmails: false },
  tips: { tipEmails: false },
  views: { viewEmails: false },
} as const;

async function stopOldList(userId: string, list: keyof typeof OLD_LISTS): Promise<boolean> {
  const set = { ...OLD_LISTS[list], updatedAt: Date.now() };
  return (await saveSettings(userId, set, { userId: userSettings.userId })) !== null;
}

// The one-click unsubscribe for each list; false when the account is gone.
export async function stopEmails(userId: string, list: EmailList): Promise<boolean> {
  if (list === "updates") return stopEmailUpdates(userId);
  return stopOldList(userId, list);
}
