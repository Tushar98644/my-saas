import { randomBytes } from "node:crypto";
import { and, eq, inArray, isNull, lt, sql } from "drizzle-orm";
import type { Db } from "@/db/client";
import { companyAlerts } from "@/db/schema";
import { insertFrom, together } from "@/db/together";
import { DEFAULT_LOCALE, isEnabledLocale, type Locale } from "@/i18n/config";
import { DAY_MS, HOUR_MS } from "@/lib/time";

// "Email me new <company> jobs" for a visitor with no account (the company page's form, src/lean/client/company-alert.ts).
// Double opt-in: a sign-up stores the address unconfirmed and sends one confirmation; the digest goes only to
// confirmed rows. Only the email, the company's slug, the page's language, a random link token and the times are kept.
export const COMPANY_ALERTS = {
  emailChars: 254,
  // Companies one address can follow.
  perEmail: 10,
  // An address never confirmed is deleted after this many days.
  pendingDays: 7,
  // A little under a day, so tomorrow's run at about the same hour still sends: at most one email a day.
  everyMs: 20 * HOUR_MS,
  jobsPerEmail: 10,
  // A post older than this when the last email went is not news, even if Otto first reads it now.
  newestMs: 30 * DAY_MS,
  addressesPerBatch: 50,
  maxAddressesPerRun: 1_000,
  // Emails a day for everybody together: sign-in codes leave from the same Resend account, 100 a day (EMAIL_LIMITS in
  // src/config/plans.ts). Raise both on a paid plan.
  confirmationsPerDay: 10,
  digestsPerDay: 5,
} as const;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// 24 random bytes as base64url.
const TOKEN = /^[A-Za-z0-9_-]{32}$/;

export const normalEmail = (value: string): string => value.trim().toLowerCase();

export function isAlertEmail(value: string): boolean {
  const email = value.trim();
  return email.length <= COMPANY_ALERTS.emailChars && EMAIL.test(email);
}

const isAlertToken = (value: string): boolean => TOKEN.test(value);

export const alertLocale = (value: string): Locale =>
  isEnabledLocale(value) ? value : DEFAULT_LOCALE;

export type AlertRequest = { email: string; company: string; locale: Locale; now: number };

// confirm: send (or send again) the confirmation with this token. confirmed: already on, nothing to send.
// full: the address already follows the most companies.
export type RequestOutcome =
  { kind: "confirm"; token: string } | { kind: "confirmed" } | { kind: "full" };

export async function requestAlert(db: Db, input: AlertRequest): Promise<RequestOutcome> {
  const { company, locale, now } = input;
  const email = normalEmail(input.email);
  const theirs = eq(companyAlerts.email, email);
  const { saved: rows } = await together(db, {
    saved: insertFrom(companyAlerts, {
      values: {
        email,
        company,
        locale,
        token: randomBytes(24).toString("base64url"),
        createdAt: now,
      },
      from: sql`where exists (select from ${companyAlerts} where ${and(theirs, eq(companyAlerts.company, company))})
        or (select count(*) from ${companyAlerts} where ${theirs}) < ${COMPANY_ALERTS.perEmail}`,
      // A second request before confirming keeps the first token, so either email's link works.
      conflict: {
        on: [companyAlerts.email, companyAlerts.company],
        set: {
          locale: sql`case when ${companyAlerts.confirmedAt} is null then excluded.locale else ${companyAlerts.locale} end`,
        },
      },
      returning: { token: companyAlerts.token, confirmedAt: companyAlerts.confirmedAt },
    }),
  });
  const [saved] = rows;
  if (!saved) return { kind: "full" };
  return saved.confirmedAt != null
    ? { kind: "confirmed" }
    : { kind: "confirm", token: saved.token };
}

export type AlertLink = { company: string; locale: Locale; confirmed: boolean };

export async function alertByToken(db: Db, token: string): Promise<AlertLink | null> {
  if (!isAlertToken(token)) return null;
  const [row] = await db
    .select({
      company: companyAlerts.company,
      locale: companyAlerts.locale,
      confirmedAt: companyAlerts.confirmedAt,
    })
    .from(companyAlerts)
    .where(eq(companyAlerts.token, token))
    .limit(1);
  return row
    ? { company: row.company, locale: alertLocale(row.locale), confirmed: row.confirmedAt != null }
    : null;
}

// The first press confirms; a second one changes nothing. Null for a token no row has (expired or unsubscribed).
export async function confirmAlert(db: Db, token: string, now: number): Promise<AlertLink | null> {
  if (!isAlertToken(token)) return null;
  const [row] = await db
    .update(companyAlerts)
    .set({ confirmedAt: sql`coalesce(${companyAlerts.confirmedAt}, ${now})` })
    .where(eq(companyAlerts.token, token))
    .returning({ company: companyAlerts.company, locale: companyAlerts.locale });
  return row ? { company: row.company, locale: alertLocale(row.locale), confirmed: true } : null;
}

// Unsubscribing from any of an address's emails stops them all: every row of the address is deleted.
export async function stopAlerts(db: Db, token: string): Promise<{ locale: Locale } | null> {
  if (!isAlertToken(token)) return null;
  const address = db
    .select({ email: companyAlerts.email })
    .from(companyAlerts)
    .where(eq(companyAlerts.token, token));
  const gone = await db
    .delete(companyAlerts)
    .where(inArray(companyAlerts.email, address))
    .returning({ token: companyAlerts.token, locale: companyAlerts.locale });
  const row = gone.find((alert) => alert.token === token);
  return row ? { locale: alertLocale(row.locale) } : null;
}

// Sign-ups never confirmed within pendingDays: their address is deleted.
export async function prunePending(db: Db, now: number): Promise<number> {
  const gone = await db
    .delete(companyAlerts)
    .where(
      and(
        isNull(companyAlerts.confirmedAt),
        lt(companyAlerts.createdAt, now - COMPANY_ALERTS.pendingDays * DAY_MS),
      ),
    )
    .returning({ id: companyAlerts.id });
  return gone.length;
}
