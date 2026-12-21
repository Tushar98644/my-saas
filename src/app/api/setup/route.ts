import { bodyOf, userRoute } from "@/features/auth/lib/user-route";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { log } from "@/lib/log";
import { readAccountSetup, saveAccountSetup } from "@/features/onboarding/lib/records";
import { type AccountSetupResponse } from "@/features/onboarding/lib/types";
import { AccountSetupChangeSchema } from "@/features/onboarding/lib/validation";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SIGN_IN = "Sign in to keep your setup.";

export const GET = userRoute(
  { signIn: SIGN_IN, name: "setup.read", failed: "Couldn't load your setup. Please try again." },
  async (user) => {
    const response: Omit<AccountSetupResponse, "ok"> = { setup: await readAccountSetup(user.id) };
    return ok(response, { headers: NO_STORE });
  },
);

export const PUT = userRoute(
  { signIn: SIGN_IN, name: "setup.save", failed: "Couldn't save that. Please try again." },
  async (user, req: Request) => {
    const data = await bodyOf(req, AccountSetupChangeSchema, "That change isn't valid.");
    const result = await saveAccountSetup(user.id, data);
    if (result.status === "no_user") {
      log.info("setup.write_after_account_deleted");
      return fail("unauthorized", SIGN_IN, 401, NO_STORE);
    }
    const response: Omit<AccountSetupResponse, "ok"> = { setup: result.setup };
    return ok(response, { headers: NO_STORE });
  },
);
