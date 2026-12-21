import { accountRoute } from "@/features/auth/lib/user-route";
import { fail, ok } from "@/lib/api/respond";
import type { EmptyOk } from "@/lib/api/types";
import { canDeleteAuthUsers, deleteAuthUser } from "@/features/auth/lib/admin";
import { clearSession } from "@/features/auth/lib/session";
import {
  BillingError,
  cancelSubscriptionForDeletion,
  type DeletionCancelResult,
} from "@/features/billing/lib";
import { log } from "@/lib/log";
import { deleteUserData } from "@/features/auth/lib/users";

export const runtime = "nodejs";

const CANCEL_FAILED_MESSAGE =
  "We couldn't cancel your subscription, so your account wasn't deleted. Try again, or email us.";
const CANCEL_UNAVAILABLE_MESSAGE =
  "We can't cancel your subscription right now, so your account wasn't deleted. Email us and we'll do it.";
const AUTH_DELETE_FAILED_MESSAGE =
  "Your resumes and data are deleted, but we couldn't finish closing your sign-in. Try again in a minute.";

// Cancel billing first (no one could manage it once rows are gone); delete the auth user last.
export const DELETE = accountRoute(
  {
    signIn: "Sign in to delete your account.",
    name: "account.delete",
    failed: "Couldn't delete your account. Please try again.",
  },
  async ({ user, billing: stored, now }) => {
    // Checked before anything is deleted, so a missing key never leaves an account half gone.
    if (!canDeleteAuthUsers()) {
      log.error("account.delete_unavailable", "Supabase secret key is not configured");
      return fail(
        "auth_unavailable",
        "Account deletion isn't available right now. Email us and we'll do it.",
        503,
      );
    }

    let billing: DeletionCancelResult;
    try {
      billing = await cancelSubscriptionForDeletion(user, now, stored);
    } catch (error) {
      if (!(error instanceof BillingError)) throw error;
      const unavailable = error.code === "unavailable";
      log.error("account.delete_blocked", error, {
        userId: user.id,
        reason: unavailable ? "billing_not_configured" : "cancel_failed",
      });
      return unavailable
        ? fail("billing_unavailable", CANCEL_UNAVAILABLE_MESSAGE, 503)
        : fail("billing_unavailable", CANCEL_FAILED_MESSAGE, 502);
    }

    await deleteUserData(user.id);
    try {
      await deleteAuthUser(user.id);
    } catch (error) {
      log.error("account.auth_delete_failed", error, { userId: user.id });
      return fail("server_error", AUTH_DELETE_FAILED_MESSAGE, 500);
    }
    await clearSession();
    log.info("account.deleted", { userId: user.id, plan: user.plan, billing });
    const response: Omit<EmptyOk, "ok"> = {};
    return ok(response);
  },
);
