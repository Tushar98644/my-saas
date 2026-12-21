import { bodyOf, userRoute } from "@/features/auth/lib/user-route";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { emailConfigured, mailPostalAddress } from "@/features/notifications/lib/email";
import type { EmailUpdatesResponse } from "@/features/notifications/lib/types";
import { readEmailUpdates, saveEmailUpdates } from "@/features/notifications/lib/updates";
import { EmailUpdatesSchema } from "@/features/notifications/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SIGN_IN = "Sign in to change your emails.";

// The one-tap opt-in for optional emails: the dashboard card and the account switch.
async function answer(userId: string): Promise<Response> {
  const updates = await readEmailUpdates(userId);
  if (updates === null) return fail("unauthorized", SIGN_IN, 401, NO_STORE);
  // No postal address, no optional emails (owner, 2026-12-16): the card and switch stay hidden until one is set.
  const emailAvailable = emailConfigured() && mailPostalAddress() !== null;
  const body: Omit<EmailUpdatesResponse, "ok"> = { ...updates, emailAvailable };
  return ok(body, { headers: NO_STORE });
}

export const GET = userRoute(
  {
    signIn: SIGN_IN,
    name: "notifications.email_updates_read",
    failed: "Couldn't load your email choice. Please try again.",
  },
  async (user) => answer(user.id),
);

export const PUT = userRoute(
  {
    signIn: SIGN_IN,
    name: "notifications.email_updates_save",
    failed: "Couldn't save your email choice. Please try again.",
  },
  async (user, req: Request) => {
    const data = await bodyOf(req, EmailUpdatesSchema, "That choice isn't valid.");
    if (!(await saveEmailUpdates(user.id, data))) {
      return fail("unauthorized", SIGN_IN, 401, NO_STORE);
    }
    return answer(user.id);
  },
);
