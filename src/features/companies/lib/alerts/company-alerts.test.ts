import { eq } from "drizzle-orm";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { getDb } from "@/db/client";
import { companyAlerts } from "@/db/schema";
import { resetDb } from "@/features/auth/lib/test-helpers";
import { resetEnvForTests } from "@/lib/env";
import type { CompanyPageData } from "@/features/jobs/lib/companies/company-pages";
import type { ListedJob } from "@/features/jobs/lib/companies/public-pages";
import type { EmailMessage, EmailSender } from "@/features/notifications/lib/email";
import { confirmEmail, digestEmail, matchUrl } from "./emails";
import {
  alertByToken,
  COMPANY_ALERTS,
  confirmAlert,
  isAlertEmail,
  prunePending,
  requestAlert,
  stopAlerts,
} from "./records";
import { runCompanyAlerts, type CompanyAlertDeps } from "./run";

const HOUR = 60 * 60 * 1_000;
const DAY = 24 * HOUR;
const NOW = Date.UTC(2026, 11, 17, 9);
const POSTAL = "1 Test Street, Springfield 00000";
const ORIGIN = "https://www.ottosensei.com";

beforeAll(() => {
  process.env.NEXT_PUBLIC_APP_URL = ORIGIN;
  resetEnvForTests();
});
afterAll(() => {
  delete process.env.NEXT_PUBLIC_APP_URL;
  resetEnvForTests();
});
beforeEach(() => resetDb());

function job(n: number, slug = "stripe"): ListedJob {
  return {
    id: `job-${slug}-${n}`,
    title: `Engineer ${n}`,
    company: slug,
    companySlug: slug,
    location: "Dublin",
    remote: n % 2 === 0,
    postedAt: NOW - DAY,
    url: `https://jobs.example.com/${slug}/${n}`,
    source: "greenhouse",
    yc: null,
  };
}

function page(slug: string, name: string, jobs: ListedJob[]): CompanyPageData {
  return {
    slug,
    name,
    jobs: jobs.length,
    remote: 0,
    hybrid: 0,
    startup: false,
    yc: null,
    careers: null,
    source: "greenhouse",
    city: null,
    detail: { jobs, families: [], cities: [] },
  };
}

type Sent = { messages: EmailMessage[]; key: string };
function fakeSender(): EmailSender & { calls: Sent[] } {
  const calls: Sent[] = [];
  return {
    calls,
    async sendBatch(messages, key) {
      calls.push({ messages, key });
      return { sent: messages.length, failed: 0 };
    },
  };
}

async function signUp(email: string, company: string, at = NOW - 3 * DAY): Promise<string> {
  const outcome = await requestAlert(await getDb(), { email, company, locale: "en", now: at });
  if (outcome.kind !== "confirm") throw new Error(`expected confirm, got ${outcome.kind}`);
  return outcome.token;
}

async function rows() {
  return (await getDb()).select().from(companyAlerts);
}

describe("company alert sign-ups (double opt-in)", () => {
  it("stores the address unconfirmed with a random token, and keeps the token on a second request", async () => {
    const token = await signUp(" Ada@Example.com ", "stripe");
    expect(token).toMatch(/^[A-Za-z0-9_-]{32}$/);
    const [row] = await rows();
    expect(row).toMatchObject({ email: "ada@example.com", company: "stripe", locale: "en" });
    expect(row?.confirmedAt).toBeNull();
    expect(await signUp("ada@example.com", "stripe")).toBe(token);
    expect(await rows()).toHaveLength(1);
  });

  it("confirms only by the token, once, and then answers confirmed with nothing to send", async () => {
    const db = await getDb();
    const token = await signUp("ada@example.com", "stripe");
    expect(await alertByToken(db, token)).toEqual({
      company: "stripe",
      locale: "en",
      confirmed: false,
    });
    expect(await confirmAlert(db, "x".repeat(32), NOW)).toBeNull();
    expect(await confirmAlert(db, "not a token", NOW)).toBeNull();
    expect(await confirmAlert(db, token, NOW)).toMatchObject({
      company: "stripe",
      confirmed: true,
    });
    await confirmAlert(db, token, NOW + DAY);
    expect((await rows())[0]?.confirmedAt).toBe(NOW);
    const again = await requestAlert(db, {
      email: "ada@example.com",
      company: "stripe",
      locale: "en",
      now: NOW,
    });
    expect(again).toEqual({ kind: "confirmed" });
  });

  it("caps the companies one address follows", async () => {
    for (let n = 0; n < COMPANY_ALERTS.perEmail; n++) await signUp("ada@example.com", `co-${n}`);
    const full = await requestAlert(await getDb(), {
      email: "ada@example.com",
      company: "one-more",
      locale: "en",
      now: NOW,
    });
    expect(full).toEqual({ kind: "full" });
  });

  it("unsubscribes every company of the address, and deletes week-old unconfirmed sign-ups", async () => {
    const db = await getDb();
    const token = await signUp("ada@example.com", "stripe");
    await signUp("ada@example.com", "figma");
    await signUp("bob@example.com", "stripe", NOW - 8 * DAY);
    expect(await stopAlerts(db, token)).toEqual({ locale: "en" });
    expect((await rows()).map((row) => row.email)).toEqual(["bob@example.com"]);
    expect(await prunePending(db, NOW)).toBe(1);
    expect(await rows()).toEqual([]);
  });

  it("checks the email's shape", () => {
    expect(isAlertEmail("ada@example.com")).toBe(true);
    expect(isAlertEmail("ada@example")).toBe(false);
    expect(isAlertEmail("ada example.com")).toBe(false);
    expect(isAlertEmail(`${"a".repeat(250)}@example.com`)).toBe(false);
  });
});

describe("company alert emails", () => {
  it("asks to confirm, says nothing more comes otherwise, and carries the one-click unsubscribe", () => {
    const message = confirmEmail({
      to: "ada@example.com",
      locale: "en",
      company: "Stripe",
      token: "t".repeat(32),
      postalAddress: POSTAL,
    });
    expect(message.subject).toBe("Confirm your Stripe job emails");
    expect(message.text).toContain(`${ORIGIN}/api/company-alerts/confirm?t=${"t".repeat(32)}`);
    expect(message.text).toContain("Ignore this email and nothing more will be sent.");
    expect(message.text).toContain(POSTAL);
    expect(message.text).not.toContain("Email settings");
    expect(message.headers).toEqual({
      "List-Unsubscribe": `<${ORIGIN}/api/company-alerts/unsubscribe?t=${"t".repeat(32)}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    });
  });

  it("lists each job with its page on Otto, and never the employer's link", () => {
    const message = digestEmail({
      to: "ada@example.com",
      locale: "en",
      companies: [{ slug: "stripe", name: "Stripe", jobs: [job(1), job(2)] }],
      token: "t".repeat(32),
      postalAddress: POSTAL,
    });
    expect(message?.subject).toBe("2 new jobs at Stripe");
    expect(message?.html).toContain(
      `href="${ORIGIN}/?job=${encodeURIComponent(job(2).id)}&amp;utm_`,
    );
    for (const body of [message?.html, message?.text]) {
      expect(body).not.toContain("jobs.example.com");
      expect(body).not.toContain("See your match");
    }
    expect(message?.text).toContain("Remote · Dublin");
    expect(message?.text).toContain(`${ORIGIN}/companies/stripe?utm_source=otto`);
    expect(
      digestEmail({
        to: "a@b.co",
        locale: "de",
        companies: [],
        token: "t".repeat(32),
        postalAddress: POSTAL,
      }),
    ).toBeNull();
  });

  it("adds a match check that reads the post where the source asks for its link", () => {
    const remoteOk: ListedJob = { ...job(1), source: "remoteok" };
    const message = digestEmail({
      to: "ada@example.com",
      locale: "en",
      companies: [{ slug: "stripe", name: "Stripe", jobs: [remoteOk] }],
      token: "t".repeat(32),
      postalAddress: POSTAL,
    });
    const match = new URL(matchUrl("en", remoteOk.url));
    expect(match.pathname).toBe("/job-match");
    expect(match.searchParams.get("job")).toBe(remoteOk.url);
    expect(message?.html).toContain("See your match");
    expect(message?.text).toContain(`See your match: ${match.href}&utm_`);
  });
});

describe("the daily company alert run", () => {
  const STRIPE = [job(1), job(2), job(3)];
  const deps = (
    sender: EmailSender,
    seen: Record<string, number>,
    pages: Record<string, CompanyPageData> = { stripe: page("stripe", "Stripe", STRIPE) },
  ): Partial<CompanyAlertDeps> => ({
    sender,
    postalAddress: POSTAL,
    readPage: async (_db, slug) => pages[slug] ?? null,
    firstSeen: async (_db, ids) =>
      new Map(ids.flatMap((id) => (id in seen ? [[id, seen[id]!]] : []))),
  });
  const run = (now: number, d: Partial<CompanyAlertDeps>) =>
    runCompanyAlerts({ now, deadline: Date.now() + 30_000 }, d);

  it("emails a confirmed address the jobs first seen since it confirmed, once a day, and never an unconfirmed one", async () => {
    const db = await getDb();
    const token = await signUp("ada@example.com", "stripe");
    await signUp("bob@example.com", "stripe");
    await confirmAlert(db, token, NOW - 2 * DAY);
    const sender = fakeSender();
    // job 1 was read before Ada confirmed; 2 and 3 after.
    const seen = {
      [STRIPE[0]!.id]: NOW - 3 * DAY,
      [STRIPE[1]!.id]: NOW - DAY,
      [STRIPE[2]!.id]: NOW - HOUR,
    };
    const outcome = await run(NOW, deps(sender, seen));
    expect(outcome.stats).toMatchObject({ emailed: 1, jobs: 2 });
    expect(sender.calls).toHaveLength(1);
    const [message] = sender.calls[0]!.messages;
    expect(message?.to).toBe("ada@example.com");
    expect(message?.subject).toBe("2 new jobs at Stripe");
    expect(message?.text).not.toContain("Engineer 1\n");
    const [ada] = await db
      .select()
      .from(companyAlerts)
      .where(eq(companyAlerts.email, "ada@example.com"));
    expect(ada?.sentAt).toBe(NOW);

    // The same day: nothing more. The next day: only jobs seen since the last email.
    await run(NOW + 2 * HOUR, deps(sender, { ...seen, [STRIPE[0]!.id]: NOW + HOUR }));
    expect(sender.calls).toHaveLength(1);
    await run(NOW + DAY, deps(sender, { ...seen, [STRIPE[0]!.id]: NOW + HOUR }));
    expect(sender.calls).toHaveLength(2);
    expect(sender.calls[1]!.messages[0]?.subject).toBe("1 new job at Stripe");
  });

  it("sends a few emails a day, to whoever waited longest first", async () => {
    const db = await getDb();
    const room = COMPANY_ALERTS.digestsPerDay;
    for (let i = 0; i < room + 2; i++)
      await confirmAlert(db, await signUp(`p${i}@example.com`, "stripe"), NOW - 2 * DAY);
    const sender = fakeSender();
    const to = () => sender.calls.at(-1)!.messages.map((message) => message.to);
    await run(NOW, deps(sender, { [STRIPE[1]!.id]: NOW - HOUR }));
    expect(to()).toHaveLength(room);
    const next = deps(sender, { [STRIPE[1]!.id]: NOW - HOUR, [STRIPE[2]!.id]: NOW + HOUR });
    await run(NOW + DAY, next);
    expect(to()).toHaveLength(room);
    expect(to().slice(0, 2)).toEqual([`p${room}@example.com`, `p${room + 1}@example.com`]);
  });

  it("never calls an old post new, though Otto first read it today", async () => {
    await confirmAlert(await getDb(), await signUp("ada@example.com", "stripe"), NOW - 2 * DAY);
    const old = { ...job(1), postedAt: NOW - 200 * DAY };
    const fresh = job(2);
    const sender = fakeSender();
    const seen = { [old.id]: NOW - HOUR, [fresh.id]: NOW - HOUR };
    await run(NOW, deps(sender, seen, { stripe: page("stripe", "Stripe", [old, fresh]) }));
    expect(sender.calls[0]!.messages[0]?.subject).toBe("1 new job at Stripe");
  });

  it("puts all of an address's companies in one email of at most 10 jobs, and sends nothing when nothing is new", async () => {
    const db = await getDb();
    const many = Array.from({ length: 12 }, (_, n) => job(n + 1, "figma"));
    for (const company of ["stripe", "figma"]) {
      await confirmAlert(db, await signUp("ada@example.com", company), NOW - 2 * DAY);
    }
    const seen = Object.fromEntries(
      [...STRIPE, ...many].map((item) => [item.id, NOW - HOUR] as const),
    );
    const sender = fakeSender();
    const pages = { stripe: page("stripe", "Stripe", STRIPE), figma: page("figma", "Figma", many) };
    await run(NOW, deps(sender, seen, pages));
    expect(sender.calls).toHaveLength(1);
    const [message] = sender.calls[0]!.messages;
    expect(message?.subject).toBe("10 new jobs at companies you follow");
    expect(message?.html.match(/<li /g)).toHaveLength(COMPANY_ALERTS.jobsPerEmail);

    const quiet = fakeSender();
    await run(NOW + DAY, deps(quiet, seen, pages));
    expect(quiet.calls).toHaveLength(0);
  });

  it("stays off without an email service or a postal address, but still deletes old sign-ups", async () => {
    await signUp("bob@example.com", "stripe", NOW - 8 * DAY);
    const outcome = await run(NOW, { sender: null, postalAddress: POSTAL });
    expect(outcome).toMatchObject({ complete: true, stats: { pruned: 1, emailed: 0 } });
    // No postal address for the footer (production today): a confirmed address gets nothing either.
    const db = await getDb();
    await confirmAlert(db, await signUp("ada@example.com", "stripe"), NOW - 2 * DAY);
    const sender = fakeSender();
    await run(NOW, { ...deps(sender, { [STRIPE[0]!.id]: NOW - HOUR }), postalAddress: null });
    expect(sender.calls).toHaveLength(0);
  });
});
