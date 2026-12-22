import { createHash } from "node:crypto";
import { asPlan } from "@/config/plans";
import { and, asc, eq, isNotNull, isNull, lte, or, sql, type SQL } from "drizzle-orm";
import { accountSectionHref } from "@/features/onboarding/components/setup/links";
import { ROUTES, upgradeHref } from "@/components/site/routes";
import { BRAND } from "@/config/brand";
import type { PlanId } from "@/config/plans";
import { getDb, type Db } from "@/db/client";
import { lockUser } from "@/db/locks";
import { users, userSettings } from "@/db/schema";
import type { Locale } from "@/i18n/config";
import { emailLink, type EmailCampaign } from "@/lib/analytics/landing";
import { appUrl } from "@/lib/env";
import { readStoredCounts, type StoredCounts } from "@/features/jobs/lib/match/match-index";
import { log } from "@/lib/log";
import { optionalEmailRoom } from "@/features/notifications/lib/budget";
import {
  mailPostalAddress,
  type EmailMessage,
  type EmailSender,
} from "@/features/notifications/lib/email";
import { OTTO_HEAD_EMAIL_PATH } from "@/features/notifications/lib/email-style";
import { emailLocale, localizedPath } from "@/features/notifications/lib/locale";
import { unsubscribeUrl } from "@/features/notifications/lib/unsubscribe";
import {
  januaryEmail,
  weeklyMatchesEmail,
  type DigestJob,
  type UpdatesEmailBase,
} from "@/features/notifications/lib/updates-emails";
import { rankNewMatches, type NewMatches } from "@/features/notifications/lib/weekly-jobs";
import { DAY_MS, HOUR_MS } from "@/lib/time";
import type { CronContext, CronOutcome } from "./run";

// The opt-in optional emails, one run for both: the January push (one day only) and the weekly matches email on Mondays. Only accounts that said yes (user_settings.marketing_opt_in_at), at most one optional email per account every 3 days, never near the transactional trial notice, within the shared daily allowance, and none at all until the sender's postal address is set. The daily workflow calls it, sometimes late or twice: every email is claimed under the account's lock first, so a repeat or overlapping run never sends twice.

export const OPTIONAL_EMAILS = {
  gapMs: 3 * DAY_MS,
  // The trial notice goes out 12 to 36 hours before a trial ends: nothing optional on that day.
  trialQuiet: { beforeEndMs: 60 * HOUR_MS, afterEndMs: 24 * HOUR_MS },
  // Mondays from 06:00 UTC, after the daily jobs read; Tuesday catches a late or failed Monday.
  weekly: { weekday: 1, fromHourUtc: 6, catchUpDays: 1 },
  postedWithinMs: 7 * DAY_MS,
  // Jobs listed in one email: Free's closest few are 5.
  listed: 8,
  january: {
    key: "2027-01-january",
    startsAt: Date.UTC(2027, 0, 4, 6),
    // Tuesday the 5th too, so a late or failed Monday run still sends it; each account gets it once.
    endsAt: Date.UTC(2027, 0, 6),
  },
  usersPerBatch: 25,
  maxChecksPerRun: 300,
} as const;

export type OptionalKind = "january" | "weekly";

const CAMPAIGN: Record<OptionalKind, EmailCampaign> = {
  january: "january",
  weekly: "weekly_jobs",
};

type Ranker = (
  db: Db,
  account: { userId: string; plan: PlanId },
  since: number,
  now: number,
  counts: StoredCounts | null,
) => Promise<NewMatches | null>;

export type OptionalEmailDeps = {
  sender: EmailSender | null;
  // Tests swap the Jobs ranking for a fixed list.
  rank?: Ranker;
};

type Row = {
  userId: string;
  lastEmailed: number;
  email: string;
  plan: PlanId;
  locale: Locale;
  weeklyFor: string | null;
  campaign: string | null;
};

type Claim = { userId: string; kind: OptionalKind; period: string; message: EmailMessage };

// ISO 8601 week of a UTC time, "2026-W51".
export function isoWeek(now: number): string {
  const date = new Date(now);
  const day = date.getUTCDay() || 7;
  const thursday = Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate() + 4 - day);
  const year = new Date(thursday).getUTCFullYear();
  const week = Math.floor((thursday - Date.UTC(year, 0, 1)) / (7 * DAY_MS)) + 1;
  return `${year}-W${String(week).padStart(2, "0")}`;
}

export function januaryOpen(now: number): boolean {
  const { startsAt, endsAt } = OPTIONAL_EMAILS.january;
  return now >= startsAt && now < endsAt;
}

export function weeklyOpen(now: number): boolean {
  const { weekday, fromHourUtc, catchUpDays } = OPTIONAL_EMAILS.weekly;
  const date = new Date(now);
  const since = (date.getUTCDay() - weekday + 7) % 7;
  if (since === 0) return date.getUTCHours() >= fromHourUtc;
  return since <= catchUpDays;
}

// What each kind needs, as SQL: the claim checks it again under the lock.
function dueSql(kind: OptionalKind, now: number): SQL {
  if (kind === "january") {
    return sql`${userSettings.campaignEmailed} is distinct from ${OPTIONAL_EMAILS.january.key}`;
  }
  return sql`${userSettings.marketingWeeklyFor} is distinct from ${isoWeek(now)}`;
}

function openKinds(now: number): OptionalKind[] {
  return [
    ...(januaryOpen(now) ? (["january"] as const) : []),
    ...(weeklyOpen(now) ? (["weekly"] as const) : []),
  ];
}

// Opted in, past the 3-day gap, and nowhere near a trial's end.
function eligible(now: number): SQL {
  const { beforeEndMs, afterEndMs } = OPTIONAL_EMAILS.trialQuiet;
  return and(
    isNotNull(userSettings.marketingOptInAt),
    or(
      isNull(userSettings.marketingEmailedAt),
      lte(userSettings.marketingEmailedAt, now - OPTIONAL_EMAILS.gapMs),
    ),
    sql`not coalesce(${users.trialEndsAt} > ${now - afterEndMs}::bigint and ${users.trialEndsAt} <= ${now + beforeEndMs}::bigint, false)`,
  ) as SQL;
}

// Never emailed counts as 0, so those accounts come first, then whoever has waited longest.
const LAST_EMAILED = sql<number>`coalesce(${userSettings.marketingEmailedAt}, 0)`.mapWith(Number);

function afterRow({ lastEmailed, userId }: Row): SQL {
  return sql`(${LAST_EMAILED}, ${users.id}) > (${lastEmailed}::bigint, ${userId}::uuid)`;
}

function rowDue(row: Row, kind: OptionalKind, now: number): boolean {
  if (kind === "january") return row.campaign !== OPTIONAL_EMAILS.january.key;
  return row.weeklyFor !== isoWeek(now);
}

function marker(kind: OptionalKind, now: number) {
  if (kind === "january") {
    return { campaignEmailed: OPTIONAL_EMAILS.january.key, marketingWeeklyFor: isoWeek(now) };
  }
  return { marketingWeeklyFor: isoWeek(now) };
}

function periodOf(kind: OptionalKind, now: number): string {
  if (kind === "january") return OPTIONAL_EMAILS.january.key;
  return isoWeek(now);
}

type Previous = {
  emailedAt: number | null;
  weeklyFor: string | null;
  campaign: string | null;
};

// Stamped under the account's lock, and only while still opted in, past the gap and due.
async function claim(
  db: Db,
  userId: string,
  kind: OptionalKind,
  now: number,
): Promise<Previous | null> {
  return db.transaction(async (tx) => {
    if (!(await lockUser(tx, userId))) return null;
    const [row] = await tx
      .select({
        emailedAt: userSettings.marketingEmailedAt,
        weeklyFor: userSettings.marketingWeeklyFor,
        campaign: userSettings.campaignEmailed,
      })
      .from(users)
      .innerJoin(userSettings, eq(userSettings.userId, users.id))
      .where(and(eq(users.id, userId), eligible(now), dueSql(kind, now)))
      .limit(1);
    if (!row) return null;
    await tx
      .update(userSettings)
      .set({ marketingEmailedAt: now, ...marker(kind, now) })
      .where(eq(userSettings.userId, userId));
    return row;
  });
}

// Nothing new this week: handled, with no email and no gap used.
async function markWeeklyHandled(db: Db, userId: string, now: number): Promise<void> {
  await db
    .update(userSettings)
    .set({ marketingWeeklyFor: isoWeek(now) })
    .where(eq(userSettings.userId, userId));
}

// Resend took none of the batch: put each account back as it was, so a later run may send it.
async function release(db: Db, claims: readonly (Claim & { previous: Previous })[], now: number) {
  for (const { userId, previous } of claims) {
    await db
      .update(userSettings)
      .set({
        marketingEmailedAt: previous.emailedAt,
        marketingWeeklyFor: previous.weeklyFor,
        campaignEmailed: previous.campaign,
      })
      .where(and(eq(userSettings.userId, userId), eq(userSettings.marketingEmailedAt, now)));
  }
}

function batchKey(claims: readonly Claim[]): string {
  const ids = claims
    .map((item) => `${item.userId}:${item.kind}:${item.period}`)
    .sort()
    .join(",");
  return `optional-${createHash("sha256").update(ids).digest("hex").slice(0, 40)}`;
}

function digest(matches: NewMatches | null): DigestJob[] {
  return (matches?.jobs ?? []).slice(0, OPTIONAL_EMAILS.listed).map((job) => ({
    id: job.id,
    title: job.title,
    company: job.company,
    location: job.location,
    remote: job.remote,
    url: job.url,
  }));
}

function baseFor(
  row: Row,
  kind: OptionalKind,
  postal: string,
  unsubscribe: string,
): UpdatesEmailBase {
  const base = appUrl();
  const at = (path: string) => new URL(localizedPath(row.locale, path), base).toString();
  const campaign = CAMPAIGN[kind];
  return {
    to: row.email,
    locale: row.locale,
    postalAddress: `${BRAND.name}, ${postal}`,
    links: {
      ottoHeadUrl: new URL(OTTO_HEAD_EMAIL_PATH, base).toString(),
      settingsUrl: at(accountSectionHref("reminders")),
      unsubscribeUrl: unsubscribe,
    },
    jobsUrl: emailLink(at(ROUTES.dashboardJobs), campaign, "jobs"),
    trialUrl: emailLink(at(upgradeHref("pro", "month")), campaign, "trial"),
  };
}

export async function runOptionalEmails(
  { now, deadline }: CronContext,
  { sender, rank = rankNewMatches }: OptionalEmailDeps,
): Promise<CronOutcome> {
  const stats = {
    checked: 0,
    weekly: 0,
    january: 0,
    nothingNew: 0,
    noRoom: 0,
    released: 0,
    emailsSent: 0,
    emailsFailed: 0,
    off: 0,
  };
  const failed = new Set<string>();
  const postal = mailPostalAddress();
  if (!postal || !sender) {
    // Without a postal address in the footer, optional emails must not go out at all.
    if (!postal) log.warn("cron.optional_emails.no_postal_address");
    stats.off = 1;
    return { stats, complete: true, failed: [] };
  }
  const db = await getDb();
  let room = await optionalEmailRoom(now, db);
  const kinds = openKinds(now);
  const anyDue = or(...kinds.map((kind) => dueSql(kind, now))) as SQL;
  let counts: StoredCounts | null | undefined;
  let last: Row | undefined;
  let complete = false;

  while (stats.checked < OPTIONAL_EMAILS.maxChecksPerRun && Date.now() < deadline) {
    if (room <= 0) {
      stats.noRoom = 1;
      break;
    }
    const rows: Row[] = await db
      .select({
        userId: users.id,
        lastEmailed: LAST_EMAILED,
        email: users.email,
        plan: users.plan,
        locale: userSettings.locale,
        weeklyFor: userSettings.marketingWeeklyFor,
        campaign: userSettings.campaignEmailed,
      })
      .from(users)
      .innerJoin(userSettings, eq(userSettings.userId, users.id))
      .where(and(eligible(now), anyDue, last && afterRow(last)))
      .orderBy(asc(LAST_EMAILED), asc(users.id))
      .limit(OPTIONAL_EMAILS.usersPerBatch)
      .then((found) =>
        found.map((row) => ({ ...row, plan: asPlan(row.plan), locale: emailLocale(row.locale) })),
      );
    last = rows.at(-1) ?? last;
    if (rows.length === 0) {
      complete = true;
      break;
    }

    const claimed: (Claim & { previous: Previous })[] = [];
    for (const row of rows) {
      if (Date.now() >= deadline || room <= 0) break;
      stats.checked += 1;
      const kind = kinds.find((item) => rowDue(row, item, now));
      if (!kind || !row.email) continue;
      try {
        const unsubscribe = unsubscribeUrl(row.userId, "updates");
        if (!unsubscribe) {
          failed.add("unsubscribe_link");
          continue;
        }
        const base = baseFor(row, kind, postal, unsubscribe);
        counts ??= await readStoredCounts(db);
        const matches = await rank(db, row, now - OPTIONAL_EMAILS.postedWithinMs, now, counts);
        const jobs = digest(matches);
        if (kind === "weekly" && jobs.length === 0) {
          await markWeeklyHandled(db, row.userId, now);
          stats.nothingNew += 1;
          continue;
        }
        const input = {
          ...base,
          found: matches?.jobs.length ?? 0,
          jobs,
          free: matches?.free ?? row.plan === "free",
          more: matches?.more ?? 0,
        };
        const message = kind === "weekly" ? weeklyMatchesEmail(input) : januaryEmail(input);
        const previous = await claim(db, row.userId, kind, now);
        if (!previous) continue;
        claimed.push({
          userId: row.userId,
          kind,
          period: periodOf(kind, now),
          message,
          previous,
        });
        stats[kind] += 1;
        room -= 1;
      } catch (error) {
        log.error("cron.optional_emails.user_failed", error, { kind });
        failed.add(kind);
      }
    }

    if (claimed.length > 0) {
      try {
        const result = await sender.sendBatch(
          claimed.map((item) => item.message),
          batchKey(claimed),
        );
        stats.emailsSent += result.sent;
        stats.emailsFailed += result.failed;
        if (result.refused) {
          await release(db, claimed, now);
          stats.released += claimed.length;
        }
      } catch (error) {
        log.error("cron.optional_emails.send_failed", error, { messages: claimed.length });
        stats.emailsFailed += claimed.length;
        failed.add("send");
      }
    }

    if (rows.length < OPTIONAL_EMAILS.usersPerBatch) {
      complete = true;
      break;
    }
  }

  return { stats, complete, failed: [...failed] };
}
