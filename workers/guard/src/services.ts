import {
  companyFile,
  NEWEST_ANSWERS,
  ofRun,
  READY_URL,
  SUGGEST_FILE,
} from "../../../src/features/board/lib/ready";
import { DAY, HOUR, setting, type Env, type Numbers } from "./config";
import { ask, bearer, count, list, post, record, Unread, word } from "./http";
import type { State } from "./state";
import { answersGone, answersOld, clock, jobFilesGone, jobFilesOld, number } from "./words";

// "later": the first number comes tomorrow, as it is the difference between two mornings. "elsewhere": no program is told.
type Level = "fine" | "watch" | "act" | "unknown" | "later" | "elsewhere";
// `alarm`: too much to wait for the morning.
export type Row = { name: string; used: string; limit: string; level: Level; alarm?: boolean };

const GB = 1e9;
const MONTH = 30 * DAY;
const startOfDay = (now: number) => Math.floor(now / DAY) * DAY;
const time = (at: number) => new Date(at).toISOString();

// A tenth of a month's limit in 24 hours is a spike: at that pace the month is used up in ten days.
export const SPIKE = 0.1;

// `pace`: a month of days like the last seven. `day`: the last 24 hours, for a limit of a month.
export function limitRow(
  name: string,
  used: number,
  limit: number,
  {
    unit = "",
    pace = 0,
    day,
    share = SPIKE,
  }: { unit?: string; pace?: number; day?: number; share?: number } = {},
): Row {
  const spike = day !== undefined && day >= share * limit;
  const full = used > 0.9 * limit;
  const level = full || spike ? "act" : used >= 0.7 * limit || pace > limit ? "watch" : "fine";
  const soon = pace > limit ? `, on the way to ${number(pace)}${unit}` : "";
  const fast = spike ? `, ${number(day)}${unit} of it in the last 24 hours` : "";
  return {
    name,
    used: `${number(used)}${unit}${soon}${fast}`,
    limit: `${number(limit)}${unit}`,
    level,
    ...(day !== undefined && (full || spike) && { alarm: true }),
  };
}

export async function supabase(env: Env, now: number, n: Numbers): Promise<Row[]> {
  const token = setting(env, "SUPABASE_TOKEN");
  const slug = setting(env, "SUPABASE_ORG");
  async function meter(id: string, more: Record<string, string> = {}) {
    const window = { start_at: time(now - MONTH), end_at: time(now), ...more };
    const url = `https://api.supabase.com/v2/organizations/${slug}/usage/meters/${id}?${new URLSearchParams(window)}`;
    const { body } = await ask("Supabase", url, { headers: bearer(token) });
    const { attributes } = record(record(body, "Supabase's answer").data, "Supabase's data");
    return record(attributes, "Supabase's meter");
  }
  const total = (from: Record<string, unknown>) =>
    count(record(from.summary, "Supabase's summary").quantity, "Supabase's number");

  const answers = await Promise.all([
    meter("egress", { variants: "uncached" }),
    meter("egress", { variants: "uncached", start_at: time(now - DAY) }),
    meter("monthly_active_users"),
  ]).catch((error: unknown) => {
    if (error instanceof Unread && error.notYet) return null;
    throw error;
  });
  // What Supabase said on 2026-12-24. The day it opens the question, the numbers come by themselves.
  if (!answers)
    return [
      {
        name: "Supabase: data sent, 30 days",
        used: `Supabase tells no program yet: look at https://supabase.com/dashboard/org/${slug}/usage`,
        limit: `${number(n.SUPABASE_EGRESS_GB)} GB`,
        level: "elsewhere",
      },
    ];
  const [sent, lastDay, people] = answers;
  const week = list(sent.buckets, "Supabase's days").flatMap((bucket) => {
    const { start_at, quantity } = record(bucket, "a day of Supabase's");
    const start = Date.parse(word(start_at, "a day's start"));
    const whole = start >= startOfDay(now) - 7 * DAY && start < startOfDay(now);
    return whole ? [count(quantity, "a day's number")] : [];
  });
  const pace = week.length < 7 ? 0 : (week.reduce((sum, day) => sum + day, 0) / 7) * 30;
  return [
    limitRow("Supabase: data sent, 30 days", total(sent) / GB, n.SUPABASE_EGRESS_GB, {
      unit: " GB",
      pace: pace / GB,
      day: total(lastDay) / GB,
    }),
    limitRow("Supabase: people signed in this month", total(people), n.SUPABASE_USERS),
  ];
}

// Cloudflare's price list. Deletes and stopped uploads are free; a name that isn't here counts as a write, the dear kind.
const WRITES = new Set(
  "ListBuckets PutBucket ListObjects PutObject CopyObject CompleteMultipartUpload CreateMultipartUpload LifecycleStorageTierTransition ListMultipartUploads UploadPart UploadPartCopy ListParts PutBucketEncryption PutBucketCors PutBucketLifecycleConfiguration".split(
    " ",
  ),
);
const READS = new Set(
  // The last two aren't on the price list: Cloudflare's own pages ask them when a bucket is looked at.
  "HeadBucket HeadObject GetObject UsageSummary GetBucketEncryption GetBucketLocation GetBucketCors GetBucketLifecycleConfiguration GetBucketSippyConfiguration GetBucketNotificationConfiguration".split(
    " ",
  ),
);
const FREE = /^(Delete|Abort)/;

const OPERATIONS = "{ sum { requests } dimensions { actionType } }";
const R2_QUERY = `query ($account: string!, $month: Time!, $week: Time!, $yesterday: Time!, $dayAgo: Time!, $today: Time!, $now: Time!) {
  viewer { accounts(filter: { accountTag: $account }) {
    month: r2OperationsAdaptiveGroups(limit: 1000, filter: { datetime_geq: $month, datetime_lt: $now }) ${OPERATIONS}
    week: r2OperationsAdaptiveGroups(limit: 1000, filter: { datetime_geq: $week, datetime_lt: $today }) ${OPERATIONS}
    day: r2OperationsAdaptiveGroups(limit: 1000, filter: { datetime_geq: $yesterday, datetime_lt: $today }) ${OPERATIONS}
    lastDay: r2OperationsAdaptiveGroups(limit: 1000, filter: { datetime_geq: $dayAgo, datetime_lt: $now }) ${OPERATIONS}
    stored: r2StorageAdaptiveGroups(limit: 1000, filter: { datetime_geq: $yesterday, datetime_lt: $now }) { max { payloadSize metadataSize } dimensions { bucketName } }
  } }
}`;

export async function cloudflare(env: Env, now: number, n: Numbers): Promise<Row[]> {
  const today = startOfDay(now);
  const variables = {
    account: setting(env, "CLOUDFLARE_ACCOUNT_ID"),
    month: time(now - MONTH),
    week: time(today - 7 * DAY),
    yesterday: time(today - DAY),
    dayAgo: time(now - DAY),
    today: time(today),
    now: time(now),
  };
  const { body } = await ask(
    "Cloudflare",
    "https://api.cloudflare.com/client/v4/graphql",
    post(setting(env, "CLOUDFLARE_TOKEN"), { query: R2_QUERY, variables }),
  );
  const { data, errors } = record(body, "Cloudflare's answer");
  if (Array.isArray(errors) && errors.length > 0)
    throw new Unread("Cloudflare refused the question");
  const { accounts } = record(record(data, "Cloudflare's data").viewer, "Cloudflare's viewer");
  const account = record(list(accounts, "Cloudflare's accounts")[0], "Cloudflare's account");

  const unknown = new Set<string>();
  const operations = (part: string) => {
    const total = { writes: 0, reads: 0 };
    for (const value of list(account[part], "R2's operations")) {
      const { sum, dimensions } = record(value, "an R2 operation");
      const name = word(record(dimensions, "its names").actionType, "its name");
      const requests = count(record(sum, "its sum").requests, "its count");
      if (FREE.test(name)) continue;
      if (READS.has(name)) total.reads += requests;
      else {
        total.writes += requests;
        if (!WRITES.has(name)) unknown.add(name);
      }
    }
    return total;
  };
  const [month, week, day, last] = [
    operations("month"),
    operations("week"),
    operations("day"),
    operations("lastDay"),
  ];
  const stored = list(account.stored, "R2's storage").reduce<number>((sum, value) => {
    const max = record(record(value, "an R2 bucket").max, "its size");
    return sum + count(max.payloadSize, "its size") + count(max.metadataSize, "its size");
  }, 0);
  return [
    limitRow("R2: files written yesterday", day.writes, n.R2_WRITES_DAY),
    limitRow("R2: files written, 30 days", month.writes, n.R2_WRITES_MONTH, {
      pace: (week.writes / 7) * 30,
      day: last.writes,
    }),
    limitRow("R2: files read, 30 days", month.reads, n.R2_READS_MONTH, {
      pace: (week.reads / 7) * 30,
      day: last.reads,
    }),
    limitRow("R2: space used", stored / GB, n.R2_GB, { unit: " GB" }),
    ...[...unknown].map((name): Row => ({
      name: `R2: a new kind of use, "${name.slice(0, 40)}"`,
      used: "counted as written",
      limit: "",
      level: "watch",
    })),
  ];
}

// `key`: what OpenRouter says of the site's key, read by the site. Null when it couldn't.
function aiRow(key: unknown, state: State): Row {
  const { usage, limit, reset } = record(key, "OpenRouter's answer to our site");
  const spent = count(usage, "OpenRouter's use");
  const before = state.aiSpent;
  state.aiSpent = spent;
  const name = "AI: dollars since yesterday morning";
  // Its own daily limit is what stops the AI bill, so a key without one is a thing to put right.
  if (typeof limit !== "number" || reset !== "daily")
    return { name, used: "", limit: "no daily limit is set on the key", level: "act" };
  if (before === null || before > spent)
    return { name, used: "first number tomorrow", limit: `$${number(limit)}`, level: "later" };
  return limitRow(name, spent - before, limit);
}

export const DOORS: Record<string, string> = {
  "ceiling:api:day": "calls to our site",
  "ceiling:pages:day": "pages made on request",
  "ceiling:crawlers:day": "pages for search engines",
  "ceiling:board:day": "job searches",
  "ceiling:mcp:day": "questions from AI apps",
  "ceiling:claude:day": "questions from Claude",
  "ceiling:activity:day": "visit notes for the statistics",
  "ceiling:open:day": "sign-in, email links and the extension",
  "code:everyone": "sign-in codes by email",
  "import:everyone": "resumes read by the free tools",
  "check:everyone": "resume checks by the free tools",
  "job:everyone": "job links opened by the free tools",
  "job-post-checker:everyone": "job posts checked by the free tools",
  "guest-jobs:everyone": "job matches for visitors without an account",
  "free:ai": "AI for free accounts",
  "free:pages": "job pages for all free accounts",
  "free:posts": "job posts for all free accounts",
  "free:new:pages": "job pages for new free accounts",
  "free:new:posts": "job posts for new free accounts",
};
const LATE_JOBS_HOURS = 30;

// The site's own numbers: src/lib/cron/guard.ts.
type Site = { rows: Row[]; lines: string[] };
export async function site(env: Env, n: Numbers, state: State): Promise<Site> {
  const url = `${env.SITE_URL?.trim() || "https://www.ottosensei.com"}/api/cron/guard`;
  const { body } = await ask("Our site", url, { headers: bearer(setting(env, "GUARD_SECRET")) });
  return siteNumbers(body, n, state);
}

export function siteNumbers(body: unknown, n: Numbers, state: State): Site {
  const answer = record(body, "our site's answer");
  const read = (field: string) => count(answer[field], `our site's ${field}`);
  const doors = list(answer.doors, "our own limits").map((value) => {
    const door = record(value, "one of our limits");
    const key = word(door.key, "its name");
    const [used, limit] = [count(door.used, "its use"), count(door.limit, "its limit")];
    return {
      ...limitRow(`Our limit: ${DOORS[key] ?? key}, yesterday`, used, limit),
      share: used / limit,
    };
  });
  const full = doors.filter(({ level }) => level !== "fine");
  const fullest = Math.max(0, ...doors.map(({ share }) => share));
  const rest: Row = {
    name: full.length > 0 ? "Our other daily limits" : "Our own daily limits, yesterday",
    used:
      full.length > 0 ? "all under 70%" : `the fullest at ${number(Math.round(fullest * 100))}%`,
    limit: "100%",
    level: "fine",
  };
  const age = answer.jobsHours;
  const [fresh, usual] = [read("newAccounts"), read("newAccountsNormally")];
  const crowd = fresh >= Math.max(50, 5 * usual);
  const stopped = list(answer.stopped, "the stopped accounts").map((value) => {
    const { id, plan, pages } = record(value, "a stopped account");
    return `${word(id, "its id")} (${word(plan, "its plan")}, ${number(count(pages, "its pages"))} pages)`;
  });
  return {
    rows: [
      limitRow("Database: size", read("databaseBytes") / 1e6, n.SUPABASE_DB_MB, { unit: " MB" }),
      limitRow("Database: connections right now", read("connections"), read("maxConnections")),
      ...full.map(({ name, used, limit, level }) => ({ name, used, limit, level })),
      rest,
      typeof age === "number"
        ? {
            name: "Job list: last renewed",
            used: `${number(Math.round(age))} hours ago`,
            limit: `${LATE_JOBS_HOURS} hours`,
            level: age > LATE_JOBS_HOURS ? "act" : "fine",
          }
        : { name: "Job list: last renewed", used: "couldn't check", limit: "", level: "unknown" },
      {
        name: "New accounts yesterday",
        used: number(fresh),
        limit: `normally ${number(Math.round(usual))}`,
        level: crowd ? "watch" : "fine",
      },
      ...(answer.ai === null
        ? [{ name: "AI", used: "couldn't check", limit: "", level: "unknown" } as const]
        : [aiRow(answer.ai, state)]),
    ],
    lines: [
      stopped.length > 0
        ? `Accounts that used up their job pages yesterday, and were stopped by the daily limit: ${stopped.join(", ")}.`
        : "No account used up its job pages yesterday.",
    ],
  };
}

// The files that browsers and the site read at Cloudflare (docs/job-files.md), asked for as a browser does. When the ready
// answers are gone the site works on, so nobody notices: every search then costs a request to Vercel.
const LATE_ANSWERS_HOURS = 30;
// Cloudflare deletes a run's files after 72 hours, whether or not a newer run is there.
const LATE_JOB_FILES_HOURS = 48;

async function publicFile(file: string, init?: RequestInit): Promise<{ body: unknown } | null> {
  try {
    return await ask("Our files at Cloudflare", `${READY_URL}/${file}`, init);
  } catch (error) {
    if (error instanceof Unread && error.status === 404) return null;
    throw error;
  }
}

// `gone`: the pointer is missing, or names a run without the files that every run has.
function fileRow(
  name: string,
  hours: number | null,
  limit: number,
  says: { gone: string; old: string },
): Row {
  const row = { name, limit: `${limit} hours` };
  if (hours === null) return { ...row, used: says.gone, level: "act" };
  const age = `made ${number(Math.round(hours))} hours ago`;
  if (hours > limit) return { ...row, used: `${age}. ${says.old}`, level: "act" };
  return { ...row, used: age, level: "fine" };
}

const hoursSince = (at: unknown, now: number) =>
  Math.max(0, now - count(at, "the time our files were made")) / HOUR;

export async function readyAnswers(now: number): Promise<Row[]> {
  const newest = await publicFile(NEWEST_ANSWERS);
  let hours: number | null = null;
  if (newest) {
    const { version, at } = record(newest.body, "the ready answers' run");
    const run = word(version, "the ready answers' run");
    const files = await Promise.all(
      [SUGGEST_FILE, companyFile(0)].map((file) =>
        publicFile(ofRun(run, file), { method: "HEAD" }),
      ),
    );
    if (!files.includes(null)) hours = hoursSince(at, now);
  }
  const says = { gone: answersGone, old: answersOld };
  return [fileRow("Ready answers to common searches", hours, LATE_ANSWERS_HOURS, says)];
}

export async function jobFiles(now: number): Promise<Row[]> {
  const latest = await publicFile("latest.json");
  const hours = latest && hoursSince(record(latest.body, "the job files' run").at, now);
  const says = { gone: jobFilesGone, old: jobFilesOld };
  return [fileRow("Job files the site reads", hours, LATE_JOB_FILES_HOURS, says)];
}

// Resend says it only beside an email it has just taken, so these are the numbers of the last one the guard sent.
export function resend({ emails }: State, now: number, n: Numbers): Row[] {
  const name = "Emails sent this month";
  if (!emails) return [{ name, used: "first number tomorrow", limit: "", level: "later" }];
  const { month, day, at } = emails;
  const sameMonth = time(at).slice(0, 7) === time(now).slice(0, 7);
  if (sameMonth && month === null)
    return [{ name, used: "couldn't check", limit: "", level: "unknown" }];
  return [
    limitRow(name, sameMonth ? (month ?? 0) : 0, n.EMAILS_MONTH),
    // Only the free plan has a limit for a day.
    ...(day === null
      ? []
      : [limitRow(`Emails sent in one day, by ${clock(at)}`, day, n.EMAILS_DAY)]),
  ];
}

// How long our server worked, as the guard has added it up itself: it can miss a few minutes, never count too many.
export function cpuRow({ cpuHours, cpuDays }: State, n: Numbers): Row {
  const hours = (list: State["cpuDays"]) => list.reduce((sum, [, ms]) => sum + ms, 0) / 3_600_000;
  return limitRow("Vercel: server work, 30 days", hours(cpuDays), n.VERCEL_CPU_HOURS, {
    unit: " hours",
    day: hours(cpuHours),
  });
}
