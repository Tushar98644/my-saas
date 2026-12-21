import { bodyOf, userRoute } from "@/features/auth/lib/user-route";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { type WorkProfileResponse } from "@/features/eligibility/lib/profile";
import { WorkProfileSchema } from "@/features/eligibility/lib/validation";
import { readWorkProfile, saveWorkProfile } from "@/features/eligibility/lib/records";
import { log } from "@/lib/log";
import { requireProTool } from "../pro-tools";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SIGN_IN = "Sign in to save your work profile.";

export const GET = userRoute(
  {
    signIn: SIGN_IN,
    name: "profile.read",
    failed: "Couldn't load your work profile. Please try again.",
  },
  async (user) => {
    const stored: Omit<WorkProfileResponse, "ok"> = await readWorkProfile(user.id);
    return ok(stored, { headers: NO_STORE });
  },
);

export const PUT = userRoute(
  {
    signIn: SIGN_IN,
    name: "profile.save",
    failed: "Couldn't save your work profile. Please try again.",
  },
  async (user, req: Request) => {
    const locked = requireProTool(user, "eligibility");
    if (locked) return locked;
    const data = await bodyOf(
      req,
      WorkProfileSchema,
      "Some of those details aren't valid. Check them and try again.",
    );
    const result = await saveWorkProfile(user.id, data);
    if (result.status === "no_user") {
      log.info("profile.write_after_account_deleted");
      return fail("unauthorized", SIGN_IN, 401);
    }
    const response: Omit<WorkProfileResponse, "ok"> = result.stored;
    return ok(response, { headers: NO_STORE });
  },
);
