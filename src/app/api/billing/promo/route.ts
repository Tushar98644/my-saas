import { withApiLocale } from "@/lib/api/localize";
import { fail, ok } from "@/lib/api/respond";
import type { PromoResponse } from "@/lib/api/types";
import { lookupPromo, parsePromoCode, promoOffer } from "@/features/billing/lib/promo";
import { clientNetwork } from "@/lib/http";
import { log } from "@/lib/log";
import { rateLimit, retryAfterHeader, waitText } from "@/lib/limits/rate-limit";
import { HOUR_MS } from "@/lib/time";

export const runtime = "nodejs";

const PROMO_LOOKUPS_PER_HOUR = 20;
// The same answer for everyone, and lookupPromo keeps Dodo's for as long.
const CACHE = "public, max-age=300, s-maxage=300";

export const GET = withApiLocale(async function GET(req: Request): Promise<Response> {
  const code = parsePromoCode(new URL(req.url).searchParams.get("code"));
  const none = { promo: null } satisfies Omit<PromoResponse, "ok">;
  if (!code) return ok(none, { headers: { "Cache-Control": CACHE } });
  try {
    const limit = await rateLimit(
      `promo:ip:${clientNetwork(req)}`,
      PROMO_LOOKUPS_PER_HOUR,
      HOUR_MS,
    );
    if (!limit.allowed) {
      return fail(
        "rate_limited",
        `Too many tries. Try again in ${waitText(limit.retryAfterMs)}.`,
        429,
        retryAfterHeader(limit.retryAfterMs),
      );
    }
    const promo = await lookupPromo(code);
    const body = { promo: promo ? promoOffer(promo) : null } satisfies Omit<PromoResponse, "ok">;
    return ok(body, { headers: { "Cache-Control": CACHE } });
  } catch (error) {
    log.error("billing.promo_failed", error);
    return fail("server_error", "Couldn't check that code. Please try again.", 500);
  }
});
