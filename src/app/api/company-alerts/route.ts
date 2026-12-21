import { z } from "zod";
import { getDb } from "@/db/client";
import { withApiLocale } from "@/lib/api/localize";
import { fail, NO_STORE, ok } from "@/lib/api/respond";
import { rejectCrossSite, rejectNonJson } from "@/features/auth/lib/route-guards";
import { confirmEmail } from "@/features/companies/lib/alerts/emails";
import {
  alertLocale,
  COMPANY_ALERTS,
  isAlertEmail,
  normalEmail,
  requestAlert,
} from "@/features/companies/lib/alerts/records";
import { clientIp, getDeviceId, readJson } from "@/lib/http";
import { companyPage } from "@/features/jobs/lib/companies/company-page-read";
import { log } from "@/lib/log";
import { emailSender, mailPostalAddress } from "@/features/notifications/lib/email";
import { rateLimitsInTurn, retryAfterHeader, waitText } from "@/lib/limits/rate-limit";
import { DAY_MS, HOUR_MS } from "@/lib/time";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// "Email me new <company> jobs" from a company page (src/lean/client/company-alert.ts), signed out: stores the
// address unconfirmed and sends one confirmation email (src/features/companies/lib/alerts). The same answer whether the address
// is new, waiting or already confirmed, so the form never tells whether someone else signed up.

const Body = z.object({
  email: z.string().max(COMPANY_ALERTS.emailChars + 64),
  company: z.string().min(1).max(200),
  locale: z.string().max(10),
  // A field people never see: a bot that fills every field fills this one.
  website: z.string().max(500).optional(),
});

// A confirmation per address a day keeps the form from mailing one inbox over and over.
const LIMITS = [
  { by: "device", max: 5, windowMs: HOUR_MS },
  { by: "ip", max: 20, windowMs: DAY_MS },
  { by: "email", max: 3, windowMs: DAY_MS },
] as const;

export const POST = withApiLocale(async function POST(req: Request): Promise<Response> {
  const blocked = rejectCrossSite(req) ?? rejectNonJson(req);
  if (blocked) return blocked;
  try {
    const body = await readJson(req, Body);
    if (!body.ok || !isAlertEmail(body.data.email)) {
      return fail("bad_request", "That request isn't valid.", 400, NO_STORE);
    }
    const { company, website } = body.data;
    if (website) {
      log.info("company_alerts.trap");
      return ok({}, { headers: NO_STORE });
    }
    const email = normalEmail(body.data.email);
    const subjects = { device: await getDeviceId(), ip: clientIp(req), email };
    const refused = await rateLimitsInTurn(
      LIMITS.map(({ by, ...limit }) => ({ key: `company-alert:${by}:${subjects[by]}`, ...limit })),
    );
    if (refused) {
      log.info("company_alerts.rate_limited", { by: LIMITS[refused.index]?.by });
      return fail(
        "rate_limited",
        `That's a lot at once. Try again in ${waitText(refused.result.retryAfterMs)}.`,
        429,
        { ...NO_STORE, ...retryAfterHeader(refused.result.retryAfterMs) },
      );
    }
    const sender = emailSender();
    const postalAddress = mailPostalAddress();
    if (!sender || !postalAddress) {
      log.warn("company_alerts.email_off");
      return fail("server_error", "Something went wrong. Please try again.", 503, NO_STORE);
    }
    const page = await companyPage(company);
    if (!page) return fail("not_found", "That request isn't valid.", 404, NO_STORE);
    const locale = alertLocale(body.data.locale);
    const now = Date.now();
    const outcome = await requestAlert(await getDb(), { email, company: page.slug, locale, now });
    if (outcome.kind === "full") {
      return fail("limit_reached", "That request isn't valid.", 409, NO_STORE);
    }
    if (outcome.kind === "confirm") {
      const message = confirmEmail({
        to: email,
        locale,
        company: page.name,
        token: outcome.token,
        postalAddress,
      });
      // One key per token and day: a resend the same day is the same email.
      const day = new Date(now).toISOString().slice(0, 10);
      const sent = await sender.sendBatch(
        [message],
        `company-alert-confirm-${outcome.token}-${day}`,
      );
      if (sent.sent === 0) {
        return fail("server_error", "Something went wrong. Please try again.", 502, NO_STORE);
      }
    }
    log.info("company_alerts.requested", { kind: outcome.kind });
    return ok({}, { headers: NO_STORE });
  } catch (error) {
    log.error("company_alerts.request_failed", error);
    return fail("server_error", "Something went wrong. Please try again.", 500, NO_STORE);
  }
});
