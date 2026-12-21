import { bodyOf, userRoute } from "@/features/auth/lib/user-route";
import { getDb } from "@/db/client";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { saveLookingFor } from "@/features/eligibility/lib/records";
import { type LookingForResponse } from "@/features/jobs/lib/feed/types";
import { noteTitles, titleVectorKey } from "@/features/jobs/lib/feed/title-vectors";
import { LookingForChoiceSchema } from "@/features/jobs/lib/feed/validation";
import { log } from "@/lib/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SIGN_IN = "Sign in to keep what you're looking for.";

export const PUT = userRoute(
  { signIn: SIGN_IN, name: "jobs.looking_for", failed: "Couldn't save that. Please try again." },
  async (user, req: Request) => {
    const data = await bodyOf(
      req,
      LookingForChoiceSchema,
      "That choice didn't work. Pick one from the list.",
    );
    const result = await saveLookingFor(user.id, data);
    if (result.status === "no_user") return fail("unauthorized", SIGN_IN, 401, NO_STORE);
    // A role typed in is embedded once by the next title vectors run, then matched by its own vector.
    const title = data.role?.title ? titleVectorKey(data.role.title) : "";
    if (title) {
      await noteTitles(await getDb(), [title], Date.now(), { touch: true }).catch(
        (error: unknown) => log.warn("jobs.looking_for_title_not_noted", {}, error),
      );
    }
    const response: Omit<LookingForResponse, "ok"> = { choice: result.stored.lookingFor };
    return ok(response, { headers: NO_STORE });
  },
);
