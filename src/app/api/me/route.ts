import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { sessionHintHeader } from "@/features/account/components/sign-in/session-hint";
import { signedIn } from "@/features/auth/lib/session";
import { meterReads, metersOf } from "@/features/billing/lib/usage/meter-rows";
import { log } from "@/lib/log";
import { mePayload } from "./payload";
import { withApiLocale } from "@/lib/api/localize";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export const GET = withApiLocale(async function GET(): Promise<Response> {
  try {
    const account = await signedIn({ reads: (id, now) => meterReads(id, now) });
    const payload = await (account
      ? mePayload(account.user, account.billing, metersOf(account))
      : mePayload(null));
    const headers = new Headers(NO_STORE);
    if (account) headers.append("Set-Cookie", sessionHintHeader(account.user.id));
    return ok(payload, { headers });
  } catch (error) {
    log.error("me.failed", error);
    return fail("server_error", "Couldn't load your account. Please try again.", 500, NO_STORE);
  }
});
