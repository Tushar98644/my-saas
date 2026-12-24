import { DAY, notNumbers, type Env } from "./config";
import { kept, normalQuarter } from "./decide";
import { Unread } from "./http";
import { behindBypass, guardRules, ownRules, sharedRule, type Firewall } from "./rules";
import {
  cloudflare,
  cpuRow,
  jobFiles,
  limitRow,
  readyAnswers,
  resend,
  site,
  supabase,
  type Row,
} from "./services";
import type { Mail } from "./state";
import type { Counts } from "./vercel";
import type { Run, Seen } from "./watch";
import { clock, NOT_TOLD, number } from "./words";

const reason = (error: unknown) => (error instanceof Unread ? error.message : "an odd answer");
const unread = (name: string, error: unknown): Row => ({
  name,
  used: `couldn't check: ${reason(error)}`,
  limit: "",
  level: "unknown",
});

const STATES: Record<Row["level"], string> = {
  fine: "fine",
  watch: "getting full",
  act: "LOOK AT THIS",
  unknown: "couldn't check",
  later: "tomorrow",
  elsewhere: "look there",
};

const unique = (lines: string[]) => [...new Set(lines)];

export async function dailyMail(env: Env, run: Run, seen: Seen): Promise<Omit<Mail, "key">> {
  const { now, act, n, state } = run;
  const read = async (service: string, rows: () => Promise<Row[]>): Promise<Row[]> => {
    try {
      return await rows();
    } catch (error) {
      console.warn(`guard: ${service}: ${String(error)}`);
      return [unread(service, error)];
    }
  };
  let accounts = ["I couldn't check the accounts."];
  const services = await Promise.all([
    read("Vercel", async () => vercelRows(run, seen)),
    read("Supabase", () => supabase(env, now, n)),
    read("Our site", async () => {
      const { rows, lines } = await site(env, n, state);
      accounts = lines;
      return rows;
    }),
    read("R2, our files at Cloudflare", () => cloudflare(env, now, n)),
    read("Job files the site reads", () => jobFiles(now)),
    read("Ready answers to common searches", () => readyAnswers(now)),
    read("Emails", async () => resend(state, now, n)),
  ]);
  const settings = notNumbers(env).map((name): Row => ({
    name: `The guard's setting ${name}`,
    used: `is no number, so I use ${number(n[name])}`,
    limit: "",
    level: "act",
  }));
  const rows = [...services.flat(), ...settings];
  const wrong = rows.filter(({ level }) => !["fine", "later", "elsewhere"].includes(level)).length;
  const { notes, news } = state;
  state.notes = [];
  state.news = [];
  const found =
    wrong === 0 ? "all fine" : `${number(wrong)} ${wrong === 1 ? "thing" : "things"} to look at`;
  return {
    subject: `Otto: ${found}${news.length > 0 ? `, and ${number(news.length)} ${news.length === 1 ? "event" : "events"} today` : ""}`,
    table: [
      ["What", "Used", "Limit", ""],
      ...[...rows]
        .sort((a, b) => Number(b.level !== "fine") - Number(a.level !== "fine"))
        .map(({ name, used, limit, level }) => [name, used, limit, STATES[level]]),
    ],
    lines: unique([
      ...news.flatMap(({ at, subject, lines }) => [
        `${clock(at)}: ${subject.replace(/^Otto:? ?/, "")}`,
        ...lines,
      ]),
      ...(seen.day
        ? [
            `In the last 24 hours ${number(seen.day.passed)} requests reached the site. The firewall turned away ${number(seen.day.refused)}, which cost nothing. A request is one page or one click that asks our site for something.`,
          ]
        : []),
      ...(notes.length > 0
        ? ["What I did since the last email:", ...notes]
        : ["I blocked nobody since the last email."]),
      ...accounts,
      NOT_TOLD,
      act
        ? "Blocking is on."
        : "I am only watching: I block nobody until you set GUARD_MODE to act (docs/guard.md).",
    ]),
  };
}

function vercelRows(run: Run, { day, firewall, problems }: Seen): Row[] {
  return [
    ...(day ? trafficRows(run, day) : []),
    ...(firewall ? [firewallRow(run, firewall)] : []),
    ...(problems.length > 0 ? [unread("Vercel", problems[0])] : []),
  ];
}

function trafficRows({ now, n, state }: Run, day: Counts): Row[] {
  const today = Math.floor(now / DAY) * DAY;
  const before = kept(state.days, now, 30).filter(([start]) => start !== today);
  state.days = [...before, [today, day.passed]];
  const sum = (days: typeof state.days) => days.reduce((all, [, passed]) => all + passed, 0);
  const week = state.days.slice(-7);
  const pace = week.length < 7 ? 0 : (sum(week) / 7) * 30;
  const name = `Vercel: requests, 30 days${day.estimate ? " (Vercel's estimate)" : ""}`;

  const seen = normalQuarter(state.hours) ?? 0;
  const known = state.normal ?? seen;
  const late = state.late * 5;
  state.late = 0;
  return [
    limitRow(name, sum(state.days), n.VERCEL_REQUESTS_MONTH, { pace, day: day.passed }),
    cpuRow(state, n),
    ...(late > 0
      ? [
          {
            name: "Vercel: its count comes late",
            used: `up to ${late} minutes`,
            limit: "",
            level: "fine",
          } as const,
        ]
      : []),
    ...(seen > known
      ? [
          {
            name: "Vercel: visits in 15 minutes, all week",
            used: number(seen),
            limit: `normally ${number(known)}`,
            level: "watch",
          } as const,
        ]
      : []),
  ];
}

function firewallRow({ state }: Run, firewall: Firewall): Row {
  const { on, rules } = firewall;
  const own = ownRules(firewall);
  const missing = (["scraper", "address"] as const).filter(
    (kind) => guardRules(firewall, kind).length === 0 && !sharedRule(firewall),
  );
  const working = rules
    .filter((rule) => rule.active && !own.includes(rule))
    .map(({ name }) => name);
  const off = state.rulesOn.filter((name) => !working.includes(name));
  state.rulesOn = working;
  const behind = behindBypass(firewall);
  const wrong = [
    ...(on ? [] : ["the firewall is switched off"]),
    ...missing.map((kind) => `the rule "[guard] ${kind}" is missing`),
    ...(behind.length > 0
      ? [
          `${number(behind.length)} of my rules, like "${behind[0]}", stand behind your rule that lets visits through, so they do nothing there: drag that rule to the end`,
        ]
      : []),
    ...off.map((name) => `the rule "${name}" was on yesterday and is off now`),
  ];
  return {
    name: "Vercel: firewall",
    used: wrong.length === 0 ? `on, ${number(working.length)} rules of yours` : wrong.join("; "),
    limit: "",
    level: wrong.length === 0 ? "fine" : "act",
  };
}
