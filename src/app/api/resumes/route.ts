import { bodyOf, userRoute } from "@/features/auth/lib/user-route";
import { NO_STORE, ok } from "@/lib/api/respond";
import type { ResumesResponse } from "@/lib/api/types";
import type { ResumeList } from "@/features/resume/lib/sync/api-types";
import { KnownResumesSchema, listBackups } from "./backups";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SIGN_IN = "Sign in to sync your resumes.";
const LIST_FAILED = "Couldn't load your saved resumes. Please try again.";

export const GET = userRoute(
  { signIn: SIGN_IN, name: "resumes.list", failed: LIST_FAILED },
  async (user) => {
    const { resumes, deletedIds } = await listBackups(user.id);
    const response: Omit<ResumesResponse, "ok"> = { resumes, deletedIds };
    return ok(response, { headers: NO_STORE });
  },
);

// The list again, with only the resumes whose version differs from the browser's sent in full.
export const POST = userRoute(
  { signIn: SIGN_IN, name: "resumes.list", failed: LIST_FAILED },
  async (user, req: Request) => {
    const data = await bodyOf(req, KnownResumesSchema, "That list of resumes isn't valid.");
    const response: Omit<ResumeList, "ok"> = await listBackups(user.id, data.known);
    return ok(response, { headers: NO_STORE });
  },
);
