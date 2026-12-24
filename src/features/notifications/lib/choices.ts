import { userSettings } from "@/db/schema";
import { saveSettings } from "@/features/account/lib/settings";
import type { EmailList } from "./types";
import { stopEmailUpdates } from "./updates";

// Emails no longer sent keep their choice, so old unsubscribe links work and no opt-out is lost.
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

export async function stopEmails(userId: string, list: EmailList): Promise<boolean> {
  if (list === "updates") return stopEmailUpdates(userId);
  return stopOldList(userId, list);
}
