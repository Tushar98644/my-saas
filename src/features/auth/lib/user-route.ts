import type { z } from "zod";
import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE } from "@/lib/api/respond";
import { readJson } from "@/lib/http";
import { log } from "@/lib/log";
import { rejectCrossSite, rejectNonJson } from "./route-guards";
import { getCurrentUser } from "./session";
import type { SessionUser } from "./types";

type UserRoute = {
  // What a signed-out visitor reads.
  signIn: string;
  // The start of this route's log names: "<name>_failed", "<name>_bad_request".
  name: string;
  // What someone reads when it broke.
  failed: string;
  // A POST, PUT or PATCH that sends no body.
  bodyless?: boolean;
  // A GET that hands over a file: refused from another site too.
  download?: boolean;
  // Answers an error the route expects; null leaves it to `failed`.
  rescue?: (error: unknown) => Response | null;
};

class BadBody extends Error {
  readonly answer: string;

  constructor(reason: string, answer: string) {
    super(reason);
    this.name = "BadBody";
    this.answer = answer;
  }
}

// A route's JSON body, checked. One that doesn't fit ends the route with `invalid`.
export async function bodyOf<S extends z.ZodType>(
  req: Request,
  schema: S,
  invalid: string,
): Promise<z.output<S>> {
  const body = await readJson(req, schema);
  if (!body.ok) throw new BadBody(body.message, invalid);
  return body.data;
}

// A route for a signed-in account. A change must come from this site and send JSON; a thrown error is logged and
// answered; error messages go out in the reader's language (withApiLocale).
export function userRoute<Args extends unknown[]>(
  { signIn, name, failed, bodyless = false, download = false, rescue }: UserRoute,
  run: (user: SessionUser, ...args: Args) => Promise<Response>,
): (...args: Args) => Promise<Response> {
  return withApiLocale(async (...args: Args) => {
    const [req] = args;
    const blocked = req instanceof Request ? refuse(req, bodyless, download) : null;
    if (blocked) return blocked;
    try {
      const user = await getCurrentUser();
      if (!user) return fail("unauthorized", signIn, 401, NO_STORE);
      return await run(user, ...args);
    } catch (error) {
      if (error instanceof BadBody) {
        log.info(`${name}_bad_request`, { reason: error.message });
        return fail("bad_request", error.answer, 400, NO_STORE);
      }
      const rescued = rescue?.(error);
      if (rescued) return rescued;
      log.error(`${name}_failed`, error);
      return fail("server_error", failed, 500, NO_STORE);
    }
  });
}

function refuse(req: Request, bodyless: boolean, download: boolean): Response | null {
  if (req.method === "GET") return download ? rejectCrossSite(req) : null;
  const crossSite = rejectCrossSite(req);
  if (crossSite || bodyless || req.method === "DELETE") return crossSite;
  return rejectNonJson(req);
}
