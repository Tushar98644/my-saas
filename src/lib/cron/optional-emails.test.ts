import { eq } from "drizzle-orm";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getDb } from "@/db/client";
import { userSettings } from "@/db/schema";
import { createUser, resetDb, setPlan } from "@/features/auth/lib/test-helpers";
import type { MatchedJob } from "@/features/jobs/lib/types";
import { resetEnvForTests } from "@/lib/env";
import { stopEmails } from "@/features/notifications/lib/choices";
import type { EmailMessage, EmailSender } from "@/features/notifications/lib/email";
import { verifyUnsubscribeToken } from "@/features/notifications/lib/unsubscribe";
import { readEmailUpdates, saveEmailUpdates } from "@/features/notifications/lib/updates";
import type { NewMatches } from "@/features/notifications/lib/weekly-jobs";
import {
  isoWeek,
  januaryOpen,
  OPTIONAL_EMAILS,
  runOptionalEmails,
  weeklyOpen,
} from "./optional-emails";

const HOUR = 60 * 60 * 1_000;
const DAY = 24 * HOUR;
// Monday 2026-12-21, 07:00 UTC: the weekly email's window is open.
const MON = Date.UTC(2026, 11, 21, 7);
const WED = Date.UTC(2026, 11, 16, 10);
const JAN4 = Date.UTC(2027, 0, 4, 7);
const POSTAL = "1 Test Street, Springfield 00000";

type Sent = { messages: EmailMessage[]; key: string };

function fakeSender(refuse = false): EmailSender & { calls: Sent[] } {
  const calls: Sent[] = [];
  return {
    calls,
    async sendBatch(messages, key) {
      calls.push({ messages, key });
      return refuse
        ? { sent: 0, failed: messages.length, refused: true as const }
        : { sent: messages.length, failed: 0 };
    },
  };
}

function job(n: number): MatchedJob {
  return {
    id: `job-${n}`,
    title: `Engineer ${n}`,
    company: `Acme ${n}`,
    location: "Berlin",
    remote: false,
    url: `https://jobs.example.com/${n}`,
  } as MatchedJob;
}

function ranker(found: number, more = 0) {
  return vi.fn(async (_db: unknown, account: { plan: string }): Promise<NewMatches> => ({
    jobs: Array.from({ length: found }, (_, i) => job(i + 1)),
    free: account.plan === "free",
    more,
  }));
}

const run = (now: number, sender: EmailSender, rank = ranker(3)) =>
  runOptionalEmails({ now, deadline: Date.now() + 30_000 }, { sender, rank });

async function optedIn(email: string, at = WED - 30 * DAY) {
  const user = await createUser(email, at - DAY);
  await saveEmailUpdates(user.id, { optIn: true, source: "card" }, at);
  return user;
}

async function settings(userId: string) {
  const [row] = await (
    await getDb()
  )
    .select()
    .from(userSettings)
    .where(eq(userSettings.userId, userId));
  return row!;
}

const allMessages = (sender: { calls: Sent[] }) => sender.calls.flatMap((call) => call.messages);

describe("runOptionalEmails", () => {
  beforeEach(async () => {
    await resetDb();
    process.env.NEXT_PUBLIC_APP_URL = "https://otto.test";
    process.env.CRON_SECRET = "test-cron-secret-0123456789";
    process.env.MAIL_POSTAL_ADDRESS = POSTAL;
    resetEnvForTests();
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    delete process.env.NEXT_PUBLIC_APP_URL;
    delete process.env.CRON_SECRET;
    delete process.env.MAIL_POSTAL_ADDRESS;
    delete process.env.EMAIL_POSTAL_ADDRESS;
    resetEnvForTests();
  });

  it("emails only accounts that opted in; nobody is in by default", async () => {
    const yes = await optedIn("yes@example.com");
    await createUser("never@example.com", WED - 40 * DAY);
    const sender = fakeSender();
    const rank = ranker(3);
    await run(MON, sender, rank);
    expect(allMessages(sender).map((m) => m.to)).toEqual(["yes@example.com"]);
    expect(rank).toHaveBeenCalledOnce();
    expect((await settings(yes.id)).marketingOptInSource).toBe("card");
  });

  it("sends nothing at all until the postal address is set, and says so in the log", async () => {
    delete process.env.MAIL_POSTAL_ADDRESS;
    await optedIn("yes@example.com");
    const sender = fakeSender();
    const outcome = await run(MON, sender);
    expect(sender.calls).toHaveLength(0);
    expect(outcome.stats.off).toBe(1);
    process.env.EMAIL_POSTAL_ADDRESS = POSTAL;
    await run(MON, sender);
    expect(allMessages(sender)).toHaveLength(1);
  });

  it("carries List-Unsubscribe headers, a working one-click link and the postal address", async () => {
    const user = await optedIn("yes@example.com");
    const sender = fakeSender();
    await run(MON, sender, ranker(7, 12));
    const [message] = allMessages(sender);
    expect(message!.headers!["List-Unsubscribe-Post"]).toBe("List-Unsubscribe=One-Click");
    const link = /^<(.+)>$/.exec(message!.headers!["List-Unsubscribe"]!)![1]!;
    const url = new URL(link);
    expect(url.searchParams.get("l")).toBe("updates");
    expect(verifyUnsubscribeToken(user.id, url.searchParams.get("t")!, "updates")).toBe(true);
    expect(message!.text).toContain(POSTAL);
    expect(message!.html).toContain(POSTAL);
    expect(message!.html).toContain("utm_campaign=weekly_jobs");
  });

  it("weekly on Free: its matches, then +N more on Pro with the trial link; Pro gets no upsell", async () => {
    const free = await optedIn("free@example.com");
    const pro = await setPlan(await optedIn("pro@example.com"), "pro");
    const sender = fakeSender();
    await run(MON, sender, ranker(5, 12));
    const byTo = new Map(allMessages(sender).map((m) => [m.to, m]));
    const freeMail = byTo.get("free@example.com")!;
    expect(freeMail.subject).toBe("5 new jobs match you this week");
    expect(freeMail.text).toContain("+12 more matches on Pro.");
    expect(freeMail.text).toContain("upgrade=1&plan=pro&interval=month");
    const proMail = byTo.get("pro@example.com")!;
    expect(proMail.text).not.toContain("more matches on Pro");
    expect(proMail.text).not.toContain("upgrade=1");
    expect((await settings(free.id)).marketingWeeklyFor).toBe(isoWeek(MON));
    expect((await settings(pro.id)).marketingWeeklyFor).toBe("2026-W52");
  });

  it("skips the weekly email with no new matches, and only runs it on Monday (Tuesday catches up)", async () => {
    const user = await optedIn("yes@example.com");
    const sender = fakeSender();
    await run(MON, sender, ranker(0));
    expect(sender.calls).toHaveLength(0);
    expect((await settings(user.id)).marketingEmailedAt).toBeNull();
    expect(weeklyOpen(Date.UTC(2026, 11, 21, 5))).toBe(false);
    expect(weeklyOpen(Date.UTC(2026, 11, 22, 20))).toBe(true);
    expect(weeklyOpen(WED)).toBe(false);
  });

  it("is idempotent: a repeated or overlapping run sends each email once", async () => {
    await optedIn("yes@example.com");
    const sender = fakeSender();
    await run(MON, sender);
    await run(MON + 1, sender);
    await run(MON + HOUR, sender);
    expect(allMessages(sender)).toHaveLength(1);
  });

  it("writes in the account's language", async () => {
    const user = await optedIn("de@example.com");
    await (
      await getDb()
    )
      .update(userSettings)
      .set({ locale: "de" })
      .where(eq(userSettings.userId, user.id));
    const sender = fakeSender();
    await run(MON, sender, ranker(3));
    expect(allMessages(sender)[0]!.subject).toBe("3 neue Jobs passen diese Woche zu dir");
  });

  it("stops after the one-click unsubscribe, and the card never asks again", async () => {
    const user = await optedIn("yes@example.com");
    expect(await stopEmails(user.id, "updates")).toBe(true);
    expect(await readEmailUpdates(user.id)).toMatchObject({ optedIn: false, promptOpen: false });
    const sender = fakeSender();
    await run(MON, sender);
    expect(sender.calls).toHaveLength(0);
  });

  it("keeps 3 days between optional emails: Monday waits after a Saturday email, Tuesday catches up", async () => {
    const user = await optedIn("yes@example.com");
    await (
      await getDb()
    )
      .update(userSettings)
      .set({ marketingEmailedAt: Date.UTC(2026, 11, 19, 10) })
      .where(eq(userSettings.userId, user.id));
    const sender = fakeSender();
    await run(MON, sender);
    expect(sender.calls).toHaveLength(0);
    await run(Date.UTC(2026, 11, 22, 11), sender);
    expect(allMessages(sender).map((m) => m.subject)).toEqual(["3 new jobs match you this week"]);
  });

  it("never sends on the day of the trial-ending notice", async () => {
    await setPlan(await optedIn("trial@example.com"), "trial", MON + 24 * HOUR);
    const sender = fakeSender();
    await run(MON, sender);
    expect(sender.calls).toHaveLength(0);
  });

  it("opens the January push on the 4th from 06:00 UTC and keeps it open through the 5th", () => {
    expect(januaryOpen(Date.UTC(2027, 0, 4, 5))).toBe(false);
    expect(januaryOpen(Date.UTC(2027, 0, 4, 6))).toBe(true);
    expect(januaryOpen(Date.UTC(2027, 0, 5, 20))).toBe(true);
    expect(januaryOpen(Date.UTC(2027, 0, 6))).toBe(false);
  });

  it("January push: only on 2027-01-04 (or the 5th as a catch-up), once per account, and it counts as that week's email", async () => {
    const user = await optedIn("yes@example.com");
    const sender = fakeSender();
    await run(Date.UTC(2027, 0, 3, 12), sender);
    expect(sender.calls).toHaveLength(0);
    await run(JAN4, sender, ranker(2));
    await run(JAN4 + HOUR, sender, ranker(2));
    const mails = allMessages(sender);
    expect(mails).toHaveLength(1);
    expect(mails[0]!.subject).toBe("January is the busiest week for job searches");
    expect(mails[0]!.html).toContain("utm_campaign=january");
    expect(await settings(user.id)).toMatchObject({
      campaignEmailed: "2027-01-january",
      marketingWeeklyFor: isoWeek(JAN4),
    });
    await run(Date.UTC(2027, 0, 11, 7), sender, ranker(2));
    expect(allMessages(sender)).toHaveLength(2);
    expect(allMessages(sender)[1]!.subject).toBe("2 new jobs match you this week");
  });

  it("starts with accounts never emailed, then the longest wait, across batches", async () => {
    vi.stubEnv("OPTIONAL_EMAILS_PER_DAY", "100");
    const db = await getDb();
    const emailed = async (email: string, at: number) => {
      const user = await optedIn(email);
      await db
        .update(userSettings)
        .set({ marketingEmailedAt: at })
        .where(eq(userSettings.userId, user.id));
    };
    await emailed("recent@example.com", MON - 7 * DAY);
    await emailed("older@example.com", MON - 14 * DAY);
    const fresh = OPTIONAL_EMAILS.usersPerBatch;
    for (let i = 0; i < fresh; i++) await optedIn(`new${i}@example.com`);
    const sender = fakeSender();
    await run(MON, sender);
    const to = allMessages(sender).map((message) => message.to);
    expect(new Set(to).size).toBe(fresh + 2);
    expect(to.slice(fresh)).toEqual(["older@example.com", "recent@example.com"]);
  });

  it("puts the claim back when Resend takes none of the batch", async () => {
    const user = await optedIn("yes@example.com");
    const refused = fakeSender(true);
    const outcome = await run(MON, refused);
    expect(outcome.stats.released).toBe(1);
    expect(await settings(user.id)).toMatchObject({
      marketingEmailedAt: null,
      marketingWeeklyFor: null,
    });
    const sender = fakeSender();
    await run(MON + HOUR, sender);
    expect(allMessages(sender)).toHaveLength(1);
  });
});

describe("email updates choice", () => {
  beforeEach(resetDb);

  it("waits on a new account and closes for good on Not now", async () => {
    const now = Date.now();
    const user = await createUser("new@example.com", now);
    expect(await readEmailUpdates(user.id, now)).toEqual({
      optedIn: false,
      promptOpen: true,
      newAccount: true,
    });
    await saveEmailUpdates(user.id, { closePrompt: true }, now);
    expect(await readEmailUpdates(user.id, now + 4 * DAY)).toEqual({
      optedIn: false,
      promptOpen: false,
      newAccount: false,
    });
    await saveEmailUpdates(user.id, { optIn: true, source: "account" }, now + 5 * DAY);
    expect((await readEmailUpdates(user.id))?.optedIn).toBe(true);
  });
});
