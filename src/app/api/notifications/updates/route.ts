import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { rejectCrossSite, rejectNonJson } from "@/lib/auth/route-guards";
import { getCurrentUser } from "@/lib/auth/session";
import { readJson } from "@/lib/http";
import { log } from "@/lib/log";
import { emailConfigured, mailPostalAddress } from "@/lib/notifications/email";
import type { EmailUpdatesResponse } from "@/lib/notifications/types";
import { readEmailUpdates, saveEmailUpdates } from "@/lib/notifications/updates";
import { EmailUpdatesSchema } from "@/lib/notifications/validation";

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

export const GET = withApiLocale(async function GET(): Promise<Response> {
  try {
    const user = await getCurrentUser();
    if (!user) return fail("unauthorized", SIGN_IN, 401, NO_STORE);
    return await answer(user.id);
  } catch (error) {
    log.error("notifications.email_updates_read_failed", error);
    return fail(
      "server_error",
      "Couldn't load your email choice. Please try again.",
      500,
      NO_STORE,
    );
  }
});

export const PUT = withApiLocale(async function PUT(req: Request): Promise<Response> {
  const blocked = rejectCrossSite(req) ?? rejectNonJson(req);
  if (blocked) return blocked;
  try {
    const user = await getCurrentUser();
    if (!user) return fail("unauthorized", SIGN_IN, 401, NO_STORE);
    const body = await readJson(req, EmailUpdatesSchema);
    if (!body.ok) {
      log.info("notifications.email_updates_bad_request", { reason: body.message });
      return fail("bad_request", "That choice isn't valid.", 400, NO_STORE);
    }
    if (!(await saveEmailUpdates(user.id, body.data))) {
      return fail("unauthorized", SIGN_IN, 401, NO_STORE);
    }
    return await answer(user.id);
  } catch (error) {
    log.error("notifications.email_updates_save_failed", error);
    return fail(
      "server_error",
      "Couldn't save your email choice. Please try again.",
      500,
      NO_STORE,
    );
  }
});
