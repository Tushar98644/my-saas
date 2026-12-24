import { DAY, HOUR, MINUTE, type Env } from "./config";
import { run } from "./index";
import type { Rule } from "./rules";
import type { State } from "./state";

// A small copy of the world for the tests: visitors, Vercel's firewall and its counts, and the other services. The guard
// itself runs as it does at Cloudflare, every five minutes.

export type Source = {
  userAgent: string;
  ja4: string;
  addresses: string[];
  paths: string[];
  bot?: string;
  // It only says that name, and solves the check it gets for it.
  pretends?: boolean;
  // The number of its network; without one, a home's.
  network?: string;
  // Whether it gets through the "are you human" check.
  human: boolean;
  perMinute: (time: number) => number;
};
// Visits that went the same way: whose, and what Vercel says of them.
type Visit = { from: Source; names: Dimensions };
type Condition = { type: string; op: string; neg?: boolean; value?: string | string[] };
type Dimensions = Record<string, string>;
type Sent = { subject: string; text: string; html: string; at: number };

export const START = Date.UTC(2026, 11, 24, 10, 0);
const RESERVED = "192.0.2.1";
const FIVE = 5 * MINUTE;
const ALARM = "Otto: a limit fills up fast: ";

export const manyAddresses = (howMany: number, network = 10) =>
  Array.from({ length: howMany }, (_, i) => `${network}.${i >> 16}.${(i >> 8) & 255}.${i & 255}`);

const guardRule = (id: string, name: string): Rule => ({
  id,
  name,
  active: false,
  description: "",
  conditionGroup: [{ conditions: [{ type: "ip_address", op: "eq", value: RESERVED }] }],
  action: { mitigate: { action: "deny" } },
});

const OWNERS: Rule[] = [
  {
    id: "rule_every",
    name: "Every visitor",
    active: true,
    description: "120 in 10 minutes",
    conditionGroup: [{ conditions: [{ type: "path", op: "re", neg: true, value: "^/api/mcp" }] }],
    action: { mitigate: { action: "rate_limit" } },
  },
  {
    id: "rule_bypass",
    name: "Bypass",
    active: true,
    description: "",
    conditionGroup: [{ conditions: [{ type: "path", op: "re", value: "^/api/" }] }],
    action: { mitigate: { action: "bypass" } },
  },
];

const STOPPED = new Set(["deny", "challenge"]);

// The free plan's three rules: the owner's refusal of scrapers stands in for the guard's own rules.
const REFUSES: Rule = {
  id: "rule_deny",
  name: "Scrapers",
  active: true,
  description: "By name",
  conditionGroup: ["BadBot", "WorseBot"].map((value) => ({
    conditions: [{ type: "user_agent", op: "sub", value }],
  })),
  action: { mitigate: { action: "deny" } },
};

// The same rule when it checks instead.
const CHECKS_THEM: Rule = { ...REFUSES, action: { mitigate: { action: "challenge" } } };

export function world({
  sources = [] as Source[],
  mode = "act",
  free = false as boolean | "checks",
} = {}) {
  const visits = new Map<number, Map<Visit, number>>();
  const kept = new Map<string, string>();
  const mails = new Map<string, Sent>();
  const subjects = () => [...mails.values()].map(({ subject }) => subject);
  const w = {
    now: START,
    sources,
    rules: [
      ...(free
        ? [structuredClone(free === "checks" ? CHECKS_THEM : REFUSES)]
        : [
            guardRule("rule_s1", "[guard] scraper"),
            guardRule("rule_s2", "[guard] scraper 2"),
            guardRule("rule_a1", "[guard] address"),
            guardRule("rule_a2", "[guard] address 2"),
          ]),
      ...structuredClone(OWNERS),
    ],
    checkUntil: 0,
    // Every change asked of Vercel, in order.
    changes: [] as { at: number; name: string; active: boolean; action: string }[],
    everybody: [] as number[],
    heartbeats: [] as string[],
    // How long Vercel takes to count a visit.
    late: 0,
    // Milliseconds that the server works in five minutes.
    cpu: 2_000,
    // What Supabase sent in the last 24 hours, in bytes.
    sentToday: 5e7,
    // Whether Cloudflare takes what the guard wants to remember.
    writable: true,
    // Answers instead of the real one, by a part of the address; undefined is the real one after all.
    broken: new Map<string, (asked: string) => Response | undefined>(),
    // What Vercel would really have said.
    answer: (asked: string): unknown => metrics(JSON.parse(asked) as Asked),
    mails: () => [...mails.values()],
    subjects: () => subjects().filter((subject) => !subject.startsWith(ALARM)),
    // The emails that a month's limit fills up too fast, which a flood brings as well.
    alarms: () => subjects().filter((subject) => subject.startsWith(ALARM)),
    env: {
      GUARD: {
        get: async (key: string) => kept.get(key) ?? null,
        put: async (key: string, value: string) => {
          if (!w.writable) throw new Error("KV PUT failed");
          kept.set(key, value);
        },
      },
      GUARD_MODE: mode,
      VERCEL_TOKEN: "vcp_test",
      VERCEL_TEAM_ID: "team_test",
      VERCEL_PROJECT_ID: "prj_test",
      SUPABASE_TOKEN: "sbp_test",
      SUPABASE_ORG: "org",
      CLOUDFLARE_TOKEN: "cf_test",
      CLOUDFLARE_ACCOUNT_ID: "account",
      GUARD_SECRET: "guard_test",
      RESEND_API_KEY: "re_test",
      EMAIL_FROM: "Otto <otto@example.com>",
      ALERT_TO: "owner@example.com",
      HEARTBEAT_URL: "https://heartbeat.example.com/ping",
    } as Env & { GUARD_MODE?: string },
    state: (): State => JSON.parse(kept.get("state") ?? "{}") as State,
    setState: (change: Partial<State>) =>
      void kept.set("state", JSON.stringify({ ...w.state(), ...change })),
    // Days of a normal pace already seen, and this morning's email already sent.
    settled(quarter = 347) {
      const hours = Array.from({ length: 160 }, (_, i): [number, number] => [
        w.now - (161 - i) * HOUR,
        quarter * 4,
      ]);
      w.setState({ hours, morning: new Date(w.now).toISOString().slice(0, 10), tried: true });
    },
    // Lets time pass; the guard runs at minute 3, 8, 13…
    async pass(ms: number) {
      const end = w.now + ms;
      // Somebody was there before the guard was.
      if (visits.size === 0) for (w.now -= HOUR; w.now < end - ms; w.now += MINUTE) minute();
      while (w.now < end) {
        if ((w.now / MINUTE) % 5 === 3)
          await run(w.env, w.now).catch((error: unknown) => {
            if (w.writable) throw error;
          });
        minute();
        w.now += MINUTE;
      }
    },
    sent: (from: Source) => sum(({ from: whose }) => whose === from),
    reached: (from: Source) =>
      sum(({ from: whose, names }) => whose === from && !STOPPED.has(names.wafAction ?? "")),
    fetch,
  };
  const sum = (which: (visit: Visit) => boolean) =>
    Math.round(
      [...visits.values()]
        .flatMap((slot) => [...slot].filter(([visit]) => which(visit)))
        .reduce((all, [, count]) => all + count, 0),
    );

  function holds(rule: Rule, from: Source, address: string, path: string): boolean {
    const groups = rule.conditionGroup as { conditions: Condition[] }[];
    return groups.some((group) => meets(group.conditions, from, address, path));
  }

  function meets(conditions: Condition[], from: Source, address: string, path: string): boolean {
    return conditions.every(({ type, op, neg = false, value = "" }) => {
      const said = {
        user_agent: from.userAgent,
        header: from.userAgent,
        ja4_digest: from.ja4,
        ip_address: address,
        geo_as_number: from.network ?? "7922",
        path,
      }[type];
      if (said === undefined) throw new Error(`unknown condition ${type}`);
      if (Array.isArray(value) !== (op === "inc")) throw new Error(`${op} of ${String(value)}`);
      const met = Array.isArray(value)
        ? value.includes(said)
        : { sub: said.includes(value), eq: said === value, re: new RegExp(value).test(said) }[op];
      if (met === undefined) throw new Error(`unknown comparison ${op}`);
      return met !== neg;
    });
  }

  // What the firewall does with a visit: its rules in order, and before them the check for everybody.
  function decide(from: Source, address: string, path: string): { action: string; rule: string } {
    if (w.now < w.checkUntil && !from.bot && !from.human) return { action: "challenge", rule: "" };
    for (const rule of w.rules) {
      if (!rule.active || !holds(rule, from, address, path)) continue;
      const { action } = (rule.action as { mitigate: { action: string } }).mitigate;
      if (action === "deny") return { action, rule: rule.id };
      if (action === "challenge")
        return { action: from.human ? "challenge-solved" : "challenge", rule: rule.id };
      if (action === "bypass") return { action, rule: rule.id };
    }
    // Who passes the check for everybody is let in like that for the hour.
    if (w.now < w.checkUntil && !from.bot) return { action: "challenge-solved", rule: "" };
    return { action: "", rule: "" };
  }

  // What the firewall does with a visit stays the same until its rules change, or a day is too much to go through.
  const routes = new Map<Source, Visit[]>();
  let rules = "";
  const routesOf = (from: Source): Visit[] =>
    from.paths.map((path) => {
      const { action, rule } = decide(from, from.addresses[0] ?? "", path);
      const names = {
        wafAction: action || (from.pretends ? "challenge-solved" : ""),
        wafRuleId: rule,
        clientUserAgent: from.userAgent,
        clientJa4Digest: from.ja4,
        botName: from.bot ?? "",
        requestPath: path,
        asnId: from.network ?? "7922",
        clientIp: from.addresses[0] ?? "",
      };
      return { from, names };
    });
  function minute() {
    const time = Math.floor(w.now / FIVE) * FIVE;
    const slot = visits.get(time) ?? new Map<Visit, number>();
    visits.set(time, slot);
    const current = JSON.stringify([w.rules, w.now < w.checkUntil]);
    if (current !== rules) routes.clear();
    rules = current;
    for (const from of w.sources) {
      const count = from.perMinute(w.now) / from.paths.length;
      if (count === 0) continue;
      const mine = routes.get(from) ?? routesOf(from);
      routes.set(from, mine);
      for (const visit of mine) slot.set(visit, (slot.get(visit) ?? 0) + count);
    }
  }

  type Asked = {
    timeRange: { start: string; end: string };
    metrics: Record<string, { metric: string; aggregation: string; filter?: string }>;
    groupBy?: string[];
    filter?: string;
    bucketSeconds?: number;
    rowLimit?: number;
  };
  function metrics(asked: Asked): object | null {
    const { timeRange, groupBy = [], filter = "", bucketSeconds, rowLimit = 1_000 } = asked;
    const [start, end] = [Date.parse(timeRange.start), Date.parse(timeRange.end)];
    if (start < w.now - DAY) return null;
    // What no free plan answers.
    if (Object.values(asked.metrics).some(({ aggregation }) => aggregation === "unique"))
      return null;
    if (Object.values(asked.metrics).some(({ metric }) => metric.includes("cpu_time")))
      return start < w.now - 30 * MINUTE
        ? null
        : { summary: [{ dimensions: {}, values: { cpu: w.cpu } }] };
    const only = matcher(filter);
    const aliases = Object.entries(asked.metrics).map(([alias, { filter = "" }]) => ({
      alias,
      counts: matcher(filter),
    }));
    const step = (bucketSeconds ?? 0) * 1_000;
    type Row = { timestamp: string; dimensions: Dimensions; values: Record<string, number> };
    const groups = new Map<string, Row>();
    const zeros = () => Object.fromEntries(aliases.map(({ alias }) => [alias, 0]));
    if (step)
      for (let at = start; at < end; at += step)
        groups.set(`${at}`, {
          timestamp: new Date(at).toISOString(),
          dimensions: {},
          values: zeros(),
        });
    // Each five minutes apart only when the question asks for it.
    const merged = new Map<number, Map<Visit, number>>();
    for (const [time, slot] of visits) {
      if (time < start || time >= end || (w.late > 0 && time + FIVE > w.now - w.late)) continue;
      const at = step ? Math.floor(time / step) * step : 0;
      const same = merged.get(at) ?? new Map<Visit, number>();
      merged.set(at, same);
      for (const [visit, count] of slot) same.set(visit, (same.get(visit) ?? 0) + count);
    }
    // The visits of one source are shared evenly by its addresses, and only a question about addresses tells them apart.
    const oneAddress = /clientIp:"([^"]+)"/.exec(filter)?.[1];
    const split = groupBy.includes("clientIp");
    const wholes = new Map<string, { from: Source; row: Row }>();
    const all = [...merged].flatMap(([at, same]) =>
      [...same].map(([visit, count]) => ({ ...visit, at, count })),
    );
    for (const { from, at, count, ...visit } of all) {
      if (oneAddress && !from.addresses.includes(oneAddress)) continue;
      const names = oneAddress ? { ...visit.names, clientIp: oneAddress } : visit.names;
      if (!only(names)) continue;
      const key = [...(step ? [at] : []), ...groupBy.map((name) => names[name])].join("\n");
      const row = groups.get(key) ?? {
        timestamp: new Date(at).toISOString(),
        dimensions: Object.fromEntries(groupBy.map((name) => [name, names[name] ?? ""])),
        values: zeros(),
      };
      groups.set(key, row);
      if (split) wholes.set(key, { from, row });
      const share = split || oneAddress ? count / from.addresses.length : count;
      for (const { alias, counts } of aliases)
        if (counts(names)) row.values[alias] = (row.values[alias] ?? 0) + share;
    }
    for (const [key, { from, row }] of wholes)
      for (const clientIp of from.addresses.slice(1))
        groups.set(`${key}\n${clientIp}`, {
          ...row,
          dimensions: { ...row.dimensions, clientIp },
          values: { ...row.values },
        });
    const rows = [...groups.values()];
    for (const { values } of rows)
      for (const alias of Object.keys(values)) values[alias] = Math.round(values[alias] ?? 0);
    if (step) return { summary: [], series: rows };
    rows.sort((a, b) => (b.values.count ?? 0) - (a.values.count ?? 0));
    return {
      summary: rows.slice(0, rowLimit),
      pagination: { hasMore: rows.length > rowLimit, nextCursor: null },
    };
  }

  async function fetch(url: string, init: RequestInit = {}): Promise<Response> {
    const body = typeof init.body === "string" ? init.body : "";
    for (const [part, answer] of w.broken) {
      const instead = url.includes(part) ? answer(body) : undefined;
      if (instead) return instead;
    }
    if (url.includes("/observability/metrics")) {
      const answer = w.answer(body);
      return answer ? Response.json(answer) : new Response("{}", { status: 402 });
    }
    if (url.includes("/firewall/config/active"))
      return Response.json({ firewallEnabled: true, rules: structuredClone(w.rules) });
    if (url.includes("/firewall/config")) {
      const asked = JSON.parse(body) as { action: string; id: string; value: Omit<Rule, "id"> };
      const { action } = (asked.value.action as { mitigate: { action: string } }).mitigate;
      w.changes.push({ at: w.now, name: asked.value.name, active: asked.value.active, action });
      w.rules = w.rules.map((rule) =>
        rule.id === asked.id ? { id: rule.id, ...asked.value } : rule,
      );
      return Response.json({});
    }
    if (url.includes("/attack-mode")) {
      w.checkUntil = (JSON.parse(body) as { attackModeActiveUntil: number }).attackModeActiveUntil;
      w.everybody.push(w.now);
      return Response.json({ attackModeEnabled: true, attackModeUpdatedAt: w.now });
    }
    if (url.includes("api.resend.com")) {
      const key = new Headers(init.headers).get("idempotency-key") ?? "";
      if (!mails.has(key)) mails.set(key, { ...(JSON.parse(body) as Sent), at: w.now });
      const headers = { "x-resend-monthly-quota": "812", "x-resend-daily-quota": "31" };
      return Response.json({ id: "1" }, { headers });
    }
    if (url.includes("heartbeat")) {
      w.heartbeats.push(url);
      return new Response("OK");
    }
    return others(url, w.now, w.sentToday);
  }

  return w;
}

export type World = ReturnType<typeof world>;

// The part of Vercel's filter language that the guard uses. Anything else is a mistake of the guard's.
const matchers = new Map<string, (names: Dimensions) => boolean>();
function matcher(filter: string): (names: Dimensions) => boolean {
  const known = matchers.get(filter);
  if (known) return known;
  const parts = filter === "" ? [] : filter.split(" AND ").map(matcherOf);
  const answers = new WeakMap<Dimensions, boolean>();
  const match = (names: Dimensions) => {
    const met = answers.get(names) ?? parts.every((part) => part(names));
    answers.set(names, met);
    return met;
  };
  matchers.set(filter, match);
  return match;
}

function matcherOf(part: string): (names: Dimensions) => boolean {
  if (part.includes(" OR ")) {
    const either = part.slice(1, -1).split(" OR ").map(matcherOf);
    return (names) => either.some((one) => one(names));
  }
  const [, not, field = "", how, value = ""] =
    /^\(?(NOT )?(\w+) ?(!=|=~|=|:)\s*(.+?)\)?$/.exec(part) ?? [];
  const quoted = [...value.matchAll(/"([^"]*)"/g)].map(([, text]) => text ?? "");
  const pattern = how === "=~" ? new RegExp(quoted[0] ?? "") : null;
  return (names) => {
    const said = names[field];
    if (said === undefined || (quoted.length === 0 && !value.endsWith("*")))
      throw new Error(`unknown filter ${part}`);
    const met = pattern
      ? pattern.test(said)
      : quoted.length > 0
        ? quoted.includes(said) !== (how === "!=")
        : said.startsWith(value.slice(0, -1));
    return met !== Boolean(not);
  };
}

function others(url: string, now: number, sentToday: number): Response {
  if (url.includes("api.supabase.com")) {
    const today = Math.floor(now / DAY) * DAY;
    const buckets = Array.from({ length: 30 }, (_, i) => ({
      start_at: new Date(today - (30 - i) * DAY).toISOString(),
      quantity: 5e7,
    }));
    const start = Date.parse(new URL(url).searchParams.get("start_at") ?? "");
    const sent = start >= now - DAY ? sentToday : 1.5e9;
    const quantity = url.includes("/egress?") ? sent : 1_200;
    return Response.json({ data: { attributes: { summary: { quantity }, buckets } } });
  }
  if (url.includes("api.cloudflare.com")) {
    const operations = (writes: number, reads: number) => [
      { sum: { requests: writes }, dimensions: { actionType: "PutObject" } },
      { sum: { requests: reads }, dimensions: { actionType: "GetObject" } },
      { sum: { requests: 9e9 }, dimensions: { actionType: "DeleteObject" } },
    ];
    const stored = [
      { max: { payloadSize: 3e9, metadataSize: 0 }, dimensions: { bucketName: "a" } },
    ];
    const account = {
      month: operations(120_000, 900_000),
      week: operations(28_000, 210_000),
      day: operations(4_000 / 2, 30_000),
      lastDay: operations(2_000, 30_000),
      stored,
    };
    return Response.json({ data: { viewer: { accounts: [account] } }, errors: null });
  }
  if (url === "https://data.ottosensei.com/latest.json")
    return Response.json({ version: "2026-12-24/9-1", at: now - 20 * HOUR });
  if (url === "https://data.ottosensei.com/answers.json")
    return Response.json({ version: "2026-12-24/9-1", at: now - 18 * HOUR });
  if (url.startsWith("https://data.ottosensei.com/v/2026-12-24/9-1/answers/"))
    return new Response();
  if (url.includes("/api/cron/guard"))
    return Response.json({
      ok: true,
      databaseBytes: 210e6,
      connections: 9,
      maxConnections: 60,
      doors: [{ key: "ceiling:board:day", used: 4_000, limit: 12_000 }],
      newAccounts: 12,
      newAccountsNormally: 9.4,
      stopped: [],
      jobsHours: 21.2,
      ai: { usage: 12.5, limit: 2, reset: "daily" },
    });
  throw new Error(`nobody answers ${url}`);
}
