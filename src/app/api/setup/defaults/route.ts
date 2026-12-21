import { cookies } from "next/headers";
import { accountRoute, bodyOf } from "@/features/auth/lib/user-route";
import { cookieLocale, LOCALE_COOKIE } from "@/i18n/routing";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { log } from "@/lib/log";
import { defaultsPart, saveSetupDefaults } from "@/features/onboarding/lib/records";
import { type SetupDefaultsResponse } from "@/features/onboarding/lib/types";
import { SetupDefaultsSchema } from "@/features/onboarding/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SIGN_IN = "Sign in to keep your setup.";

// Any plan: it only fills blank settings once, and Free's job matches never read work rights.
export const POST = accountRoute(
  {
    signIn: SIGN_IN,
    name: "setup.defaults",
    failed: "Couldn't save that. Please try again.",
    reads: (id) => ({ settings: defaultsPart(id) }),
  },
  async ({ user, rows, now }, req: Request) => {
    const data = await bodyOf(req, SetupDefaultsSchema, "That change isn't valid.");
    const locale = cookieLocale((await cookies()).get(LOCALE_COOKIE)?.value);
    const result = await saveSetupDefaults(user.id, data, locale, now, rows.settings[0] ?? null);
    if (result.status === "no_user") {
      log.info("setup.defaults_after_account_deleted");
      return fail("unauthorized", SIGN_IN, 401, NO_STORE);
    }
    const response: Omit<SetupDefaultsResponse, "ok"> = { setup: result.setup, ...result.work };
    return ok(response, { headers: NO_STORE });
  },
);
