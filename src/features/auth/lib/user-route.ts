import type { z } from "zod";
import type { PlanId } from "@/config/plans";
import type { Parts } from "@/db/together";
import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE } from "@/lib/api/respond";
import { readJson } from "@/lib/http";
import { log } from "@/lib/log";
import { burstLimit } from "@/lib/limits/burst-limit";
import { retryAfterHeader, waitLong, type RateLimitResult } from "@/lib/limits/rate-limit";
import { DAY_MS, MINUTE_MS } from "@/lib/time";
import { rejectCrossSite, rejectNonJson } from "./route-guards";
import { signedIn, type AccountId, type AccountLimit, type SignedIn } from "./session";
import type { SessionUser } from "./types";

type UserRoute = {
  signIn: string;
  name: string;
  failed: string;
  bodyless?: boolean;
  download?: boolean;
  rescue?: (error: unknown) => Response | null;
};

export type NoParts = Record<never, never>;

type Limits = AccountLimit | readonly AccountLimit[] | null;

type AccountRoute<P extends Parts, Args extends unknown[]> = UserRoute & {
  reads?: (id: AccountId, now: number) => P;
  // Runs before anyone is known, so it must refuse nothing.
  readsFor?: (...args: Args) => Promise<(id: AccountId, now: number) => P>;
  limit?: (...args: NoInfer<Args>) => Limits | Promise<Limits>;
  counted?: (plan: PlanId) => boolean;
  tooMany?: (result: RateLimitResult, shared: boolean, plan: PlanId) => Response;
};

class BadBody extends Error {
  readonly answer: string;

  constructor(reason: string, answer: string) {
    super(reason);
    this.name = "BadBody";
    this.answer = answer;
  }
}

const bodies = new WeakMap<Request, ReturnType<typeof readJson>>();

export async function bodyOf<S extends z.ZodType>(
  req: Request,
  schema: S,
  invalid: string,
): Promise<z.output<S>> {
  const body = await readOnce(req, schema);
  if (!body.ok) throw new BadBody(body.message, invalid);
  return body.data;
}

export async function bodyIfFits<S extends z.ZodType>(
  req: Request,
  schema: S,
): Promise<z.output<S> | null> {
  const body = await readOnce(req, schema);
  return body.ok ? body.data : null;
}

function readOnce<S extends z.ZodType>(req: Request, schema: S) {
  const read = bodies.get(req) ?? readJson(req, schema);
  bodies.set(req, read);
  return read as ReturnType<typeof readJson<S>>;
}

// A change must come from this site and send JSON.
export function accountRoute<P extends Parts = NoParts, Args extends unknown[] = []>(
  route: AccountRoute<P, Args>,
  run: (account: SignedIn<P>, ...args: Args) => Promise<Response>,
): (...args: Args) => Promise<Response> {
  const { signIn, name, failed, bodyless = false, download = false, rescue } = route;
  return withApiLocale(async (...args: Args) => {
    const [req] = args;
    const blocked = req instanceof Request ? refuse(req, bodyless, download) : null;
    if (blocked) return blocked;
    try {
      const { limit } = route;
      const account = await signedIn<P>({
        reads: (await route.readsFor?.(...args)) ?? route.reads,
        counted: route.counted,
        limits: limit && (async () => [(await limit(...args)) ?? []].flat()),
      });
      if (!account) return fail("unauthorized", signIn, 401, NO_STORE);
      const tooFast = limitAccount(account.user.id);
      if (tooFast) return tooFast;
      const { refused } = account;
      if (refused && route.tooMany) {
        return route.tooMany(refused.result, refused.shared, account.user.plan);
      }
      return await run(account, ...args);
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

// Counted in this server's memory: a row written per call would cost more than the call.
const ACCOUNT_CALLS = { minute: 90, day: 2_000 } as const;

export function limitAccount(id: string): Response | null {
  const hit = [
    burstLimit(`account:${id}`, ACCOUNT_CALLS.minute, MINUTE_MS),
    burstLimit(`account:day:${id}`, ACCOUNT_CALLS.day, DAY_MS),
  ].find(({ allowed }) => !allowed);
  if (!hit) return null;
  log.warn("account.rate_limited", {});
  return fail(
    "rate_limited",
    `That's a lot at once. Try again in ${waitLong(hit.retryAfterMs)}.`,
    429,
    { ...NO_STORE, ...retryAfterHeader(hit.retryAfterMs) },
  );
}

export function userRoute<Args extends unknown[]>(
  route: UserRoute,
  run: (user: SessionUser, ...args: Args) => Promise<Response>,
): (...args: Args) => Promise<Response> {
  return accountRoute<NoParts, Args>(route, ({ user }, ...args) => run(user, ...args));
}

function refuse(req: Request, bodyless: boolean, download: boolean): Response | null {
  if (req.method === "GET") return download ? rejectCrossSite(req) : null;
  const crossSite = rejectCrossSite(req);
  if (crossSite || bodyless || req.method === "DELETE") return crossSite;
  return rejectNonJson(req);
}
