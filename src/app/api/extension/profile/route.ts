import { ok } from "@/lib/api/respond";
import type { SignedIn } from "@/features/auth/lib/session";
import { profileReads, readExtensionProfile } from "@/features/extension/lib/profile";
import { extensionPreflight, extensionRoute } from "@/features/extension/lib/route";
import type { ExtensionProfileBody } from "@/features/extension/lib/types";
import { HOUR_MS } from "@/lib/time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const LIMIT = { name: "profile", limit: 240, windowMs: HOUR_MS };
const VERSION = /^[A-Za-z0-9_-]{22}$/;

// What the badge matches against: resume lines without contacts, the work profile and where they look.
export async function GET(req: Request): Promise<Response> {
  type Asking = SignedIn<ReturnType<typeof profileReads>>;
  const answer = async ({ user, rows }: Asking, headers: Record<string, string>) => {
    const known = new URL(req.url).searchParams.get("known");
    const version = known && VERSION.test(known) ? known : null;
    const read = await readExtensionProfile(user, version, rows);
    const response: ExtensionProfileBody = read.unchanged
      ? { unchanged: true, version: read.version }
      : { unchanged: false, profile: read.profile };
    return ok(response, { headers });
  };
  return extensionRoute(req, LIMIT, answer, { reads: profileReads });
}

export function OPTIONS(req: Request): Response {
  return extensionPreflight(req);
}
