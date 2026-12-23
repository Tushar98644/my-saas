import { createHash, timingSafeEqual } from "node:crypto";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { MIN_CRON_SECRET_LENGTH } from "@/lib/cron/auth";
import { readGuardNumbers } from "@/lib/cron/guard";
import { log } from "@/lib/log";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const digest = (value: string) => createHash("sha256").update(value).digest();

// Its own secret, which opens nothing else: CRON_SECRET also starts every job and signs the links in our emails.
function allowed(req: Request): boolean {
  const secret = process.env.GUARD_SECRET?.trim() ?? "";
  if (secret.length < MIN_CRON_SECRET_LENGTH) return false;
  const asked = req.headers.get("authorization") ?? "";
  return timingSafeEqual(digest(asked), digest(`Bearer ${secret}`));
}

// Not a job (runCronRoute), as it answers with the numbers themselves and must not log them: the guard outside the site
// asks for them every morning.
export async function GET(req: Request): Promise<Response> {
  if (!allowed(req)) return fail("unauthorized", "Not allowed.", 401, NO_STORE);
  try {
    return ok(await readGuardNumbers(Date.now()), { headers: NO_STORE });
  } catch (error) {
    log.error("cron.guard.failed", error);
    return fail("server_error", "Could not read the numbers.", 500, NO_STORE);
  }
}
