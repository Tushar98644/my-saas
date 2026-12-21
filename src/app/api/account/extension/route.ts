import { accountRoute, userRoute, type NoParts } from "@/features/auth/lib/user-route";
import { trackExtensionConnected } from "@/lib/analytics/retention";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import {
  extensionConnection,
  issueExtensionToken,
  revokeExtensionTokens,
} from "@/features/extension/lib/tokens";
import type {
  ExtensionConnectionResponse,
  ExtensionConnectResponse,
} from "@/features/extension/lib/types";
import { log } from "@/lib/log";
import { retryAfterHeader, waitText } from "@/lib/limits/rate-limit";
import { HOUR_MS } from "@/lib/time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const SIGN_IN = "Sign in to connect the Otto extension.";
const CONNECTS_PER_HOUR = 20;

export const GET = userRoute(
  {
    signIn: SIGN_IN,
    name: "extension.connection",
    failed: "Couldn't check the extension. Please try again.",
  },
  async (user) => {
    const response: Omit<ExtensionConnectionResponse, "ok"> = {
      connection: await extensionConnection(user.id),
    };
    return ok(response, { headers: NO_STORE });
  },
);

// The connect page asks for a token with the session cookie; it reaches only this site's own scripts.
export const POST = accountRoute<NoParts, [Request]>(
  {
    signIn: SIGN_IN,
    name: "extension.connect",
    failed: "Couldn't connect the extension. Please try again.",
    limit: () => ({ key: "extension:connect:", max: CONNECTS_PER_HOUR, windowMs: HOUR_MS }),
    tooMany: ({ retryAfterMs }) =>
      fail("rate_limited", `Too many tries. Try again in ${waitText(retryAfterMs)}.`, 429, {
        ...NO_STORE,
        ...retryAfterHeader(retryAfterMs),
      }),
  },
  async ({ user }) => {
    const issued = await issueExtensionToken(user.id);
    if (!issued) return fail("unauthorized", SIGN_IN, 401, NO_STORE);
    log.info("extension.connected", {});
    trackExtensionConnected(user.id);
    const response: Omit<ExtensionConnectResponse, "ok"> = issued;
    return ok(response, { headers: NO_STORE });
  },
);

// Disconnect from the Account page: every browser's token goes at once.
export const DELETE = userRoute<[Request]>(
  {
    signIn: SIGN_IN,
    name: "extension.disconnect",
    failed: "Couldn't disconnect the extension. Please try again.",
  },
  async (user) => {
    const revoked = await revokeExtensionTokens(user.id);
    log.info("extension.disconnected", { revoked });
    return ok({ revoked }, { headers: NO_STORE });
  },
);
