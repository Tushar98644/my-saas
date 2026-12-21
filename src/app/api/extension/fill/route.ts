import { fail, ok } from "@/lib/api/respond";
import type { SignedIn } from "@/features/auth/lib/session";
import { fillReads, readFillProfile } from "@/features/extension/lib/fill";
import { extensionPreflight, extensionRoute, fillRequired } from "@/features/extension/lib/route";
import { EXTENSION_LIMITS, type FillProfileResponse } from "@/features/extension/lib/types";
import { ResumeIdSchema } from "@/features/extension/lib/validation";
import { HOUR_MS } from "@/lib/time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LIMIT = { name: "fill", limit: 240, windowMs: HOUR_MS };

// What Fill with Otto puts into a form: contacts and history from the resume it will send, and the saved answers.
export async function GET(req: Request): Promise<Response> {
  const params = new URL(req.url).searchParams;
  const picked = ResumeIdSchema.safeParse(params.get("resume"));
  const url = (params.get("url") ?? "").slice(0, EXTENSION_LIMITS.urlChars) || null;
  const reads = fillReads(picked.data ?? null, url);
  type Asking = SignedIn<ReturnType<typeof reads>>;
  const answer = async ({ user, rows }: Asking, headers: Record<string, string>) => {
    const blocked = fillRequired(user, headers);
    if (blocked) return blocked;
    const fill = await readFillProfile(user, url, rows);
    if (!fill) {
      return fail(
        "not_found",
        "Otto needs a resume saved to your account to fill this in. Add one in Otto, then try again.",
        404,
        headers,
      );
    }
    const response: Omit<FillProfileResponse, "ok"> = { fill };
    return ok(response, { headers });
  };
  return extensionRoute(req, LIMIT, answer, { reads });
}

export function OPTIONS(req: Request): Response {
  return extensionPreflight(req);
}
