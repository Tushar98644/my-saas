import { fail, NO_STORE } from "@/lib/api/respond";
import type { Parts } from "@/db/together";
import type { AccountLimit, Ask } from "@/features/auth/lib/session";
import type { SessionUser } from "@/features/auth/lib/types";
import { upgradeHeadline } from "@/features/billing/lib/upgrade-headline";
import { env, isProduction } from "@/lib/env";
import { log } from "@/lib/log";
import { retryAfterHeader, waitText } from "@/lib/limits/rate-limit";
import { extensionAccess } from "./plan";
import { bearerToken, verifyExtensionToken } from "./tokens";

// The unpacked dev build's id, fixed by the public key in extension/manifest.ts.
export const DEV_EXTENSION_ID = "noofbknlfdjpiihgeghjeoalkjlfafeb";
// Otto for Chrome's Chrome Web Store id (more can come from OTTO_EXTENSION_IDS).
export const STORE_EXTENSION_IDS: readonly string[] = ["mbndcajinpcaohjpphabgkmadkhccoeo"];

const EXTENSION_ID = /^[a-p]{32}$/;

function allowedExtensionOrigins(): ReadonlySet<string> {
  const ids = new Set<string>(STORE_EXTENSION_IDS);
  for (const raw of (env().OTTO_EXTENSION_IDS ?? "").split(",")) {
    const id = raw.trim();
    if (EXTENSION_ID.test(id)) ids.add(id);
  }
  if (!isProduction()) ids.add(DEV_EXTENSION_ID);
  return new Set([...ids].map((id) => `chrome-extension://${id}`));
}

function allowed(origin: string | null): origin is string {
  return origin !== null && allowedExtensionOrigins().has(origin);
}

function extensionHeaders(req: Request): Record<string, string> {
  const origin = req.headers.get("origin");
  const headers: Record<string, string> = { ...NO_STORE, Vary: "Origin" };
  if (!allowed(origin)) return headers;
  return {
    ...headers,
    "Access-Control-Allow-Origin": origin,
    "Access-Control-Allow-Headers": "authorization, content-type",
    "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
    "Access-Control-Max-Age": "600",
  };
}

export function extensionPreflight(req: Request): Response {
  if (!allowed(req.headers.get("origin"))) {
    return new Response(null, { status: 403, headers: { Vary: "Origin" } });
  }
  return new Response(null, { status: 204, headers: extensionHeaders(req) });
}

export type ExtensionLimit = { name: string; limit: number; windowMs: number };

export const SIGNED_OUT = "Connect the Otto extension to your account again.";

// Bearer only, never cookies: a page the person visits can't borrow their session here.
export async function extensionRoute<P extends Parts = Record<never, never>>(
  req: Request,
  limit: ExtensionLimit,
  handler: (
    auth: NonNullable<Awaited<ReturnType<typeof verifyExtensionToken<P>>>>,
    headers: Record<string, string>,
  ) => Promise<Response>,
  // More of the account's rows, read with the token, and limits counted once this route's own allows the call.
  { reads, limits = [] }: { reads?: Ask<P>["reads"]; limits?: readonly AccountLimit[] } = {},
): Promise<Response> {
  const headers = extensionHeaders(req);
  const origin = req.headers.get("origin");
  // The extension sends its own origin; any web page's is refused before the token is looked at.
  if (origin !== null && !allowed(origin)) {
    return fail(
      "forbidden",
      "That request came from another website, so it wasn't allowed.",
      403,
      headers,
    );
  }
  const token = bearerToken(req);
  if (!token) return fail("unauthorized", SIGNED_OUT, 401, headers);
  try {
    const own = { key: `extension:${limit.name}:`, max: limit.limit, windowMs: limit.windowMs };
    const auth = await verifyExtensionToken<P>(token, Date.now(), {
      limits: [own, ...limits],
      reads,
    });
    if (!auth) return fail("unauthorized", SIGNED_OUT, 401, headers);
    if (auth.refused?.index === 0) {
      const rate = auth.refused.result;
      return fail(
        "rate_limited",
        `That's a lot at once. Try again in ${waitText(rate.retryAfterMs)}.`,
        429,
        { ...headers, ...retryAfterHeader(rate.retryAfterMs) },
      );
    }
    return await handler(auth, headers);
  } catch (error) {
    log.error(`extension.${limit.name}_failed`, error);
    return fail(
      "server_error",
      "Something went wrong on our side. Please try again.",
      500,
      headers,
    );
  }
}

// Fill with Otto and its drafts follow the plan rule in plan.ts: Pro.
export function fillRequired(user: SessionUser, headers: Record<string, string>): Response | null {
  if (extensionAccess(user.plan).fill) return null;
  log.info("extension.fill_upgrade_required", { plan: user.plan });
  return fail(
    "upgrade_required",
    `Fill with Otto comes with Pro. ${upgradeHeadline()}.`,
    402,
    headers,
  );
}

// A response built elsewhere (the metered answer flow), with the extension's CORS headers added.
export function withExtensionHeaders(res: Response, headers: Record<string, string>): Response {
  const merged = new Headers(res.headers);
  for (const [name, value] of Object.entries(headers)) merged.set(name, value);
  return new Response(res.body, {
    status: res.status,
    statusText: res.statusText,
    headers: merged,
  });
}
