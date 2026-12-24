import { DAY, HOUR, MINUTE, setting, type Env } from "./config";
import {
  PEOPLES,
  SYSTEMS,
  total,
  type Kind,
  type Pages,
  type Program,
  type Target,
  type Browser,
  type Spread,
} from "./decide";
import { ask, bearer, count, list, post, record, Unread, word } from "./http";
import { EXEMPT, groupEnds, stepOf, type Firewall, type Rule, type RuleChange } from "./rules";

const API = "https://api.vercel.com";
// One row for each request, whatever the firewall did with it. Its names are public in Vercel's own command line tool
// (cli-core/src/util/firewall/dimensions.ts), and a team on any plan may ask for its last 24 hours. Checked on the free
// plan on 2026-12-23: counts, filters and groups by one or two names are answered. Distinct counts, ISR reads and data
// sent are not (402).
const METRIC = "vercel.firewall_action.count";
// What our server worked, which every plan may ask for the last half hour.
const CPU = "vercel.function_invocation.function_cpu_time_ms";

// Stopped at the firewall, which costs nothing. Everything else reached the site: no action, allow, bypass, log, and
// challenge-solved. One pattern each, as Vercel takes only a few levels in one filter.
const PASSED = '(NOT wafAction =~ "^(deny|challenge|challenge-failed|rate_limit|redirect)$")';
const CHECKED = 'wafAction =~ "^(challenge|challenge-failed)$"';
const BOT = 'botName!=""';
// Who can't pass a check is no visitor here: verified bots, and the callers of EXEMPT.
const NOT_EXEMPT = `(NOT requestPath =~ "${EXEMPT}")`;
// A real one is never asked for a check, so who solved one only says a good bot's name (2026-12-24: Vercel notes the name a
// program gives, even while it checks it).
export const VISITORS = `${NOT_EXEMPT} AND (botName="" OR wafAction="challenge-solved")`;
// Not our API, nor the scripts and styles that come with a page.
const PAGES = "(NOT requestPath:/api/*) AND (NOT requestPath:/_l/*)";
const VISITS = `${PASSED} AND ${VISITORS}`;
const says = (systems: string) => `clientUserAgent =~ "${systems}"`;

// A name as a pattern: any sign that means something in a pattern stands for any one sign.
const saysExactly = (system: string) => says(system.replace(/[^\w ;,/-]/g, "."));

const quoted = (value: string) => `"${value.replace(/\\/g, "\\\\").replace(/"/g, '\\"')}"`;
export const madeBy = (target: Target): string =>
  target.kind === "address"
    ? `(clientIp:${quoted(target.ip)})`
    : `(clientJa4Digest:${quoted(target.ja4)}) AND (${target.system ? saysExactly(target.system) : `NOT ${says(PEOPLES)}`})`;
const iso = (time: number) => new Date(Math.floor(time / 1_000) * 1_000).toISOString();

type Window = { start: number; end: number };
export type Counts = { passed: number; refused: number; checked: number; estimate: boolean };
// The newest quarter of an hour that Vercel has counted. `pieces`: visits in each five minutes of the last half hour. `bots`
// and `apps`: what no check can sort, in the quarter. `late`: how many five minutes Vercel is behind.
export type Pace = {
  quarter: Window;
  pieces: [start: number, visits: number][];
  bots: number;
  apps: number;
  late: number;
};

export const lastDay = (now: number): Window => ({ start: now - DAY + MINUTE, end: now });
export const lastHour = (now: number): Window => ({ start: now - HOUR, end: now });

const FIVE = 5 * MINUTE;

// What to count: a filter for each number asked, "" for every request.
type Metrics = Record<string, string>;
type Query = { groupBy?: string[]; filter?: string; rowLimit?: number; bucketSeconds?: number };

// At least this many addresses made the visits, from the visits of the 500 busiest: every other one made no more than the
// last of these. (Vercel counts addresses by itself only on a paid plan.) `all`: every visit, when there are more.
export function leastAddresses(busiest: number[], all: number): number {
  const rest = all - busiest.reduce((sum, visits) => sum + visits, 0);
  return busiest.length + Math.max(0, Math.floor(rest / Math.max(1, busiest.at(-1) ?? 1)));
}

export type Vercel = ReturnType<typeof vercel>;

// `waiting`: Vercel asked for a pause in the traffic questions; the firewall is still read and changed.
export function vercel(env: Env, waiting: boolean) {
  let wait = waiting;
  const token = setting(env, "VERCEL_TOKEN");
  const teamId = setting(env, "VERCEL_TEAM_ID");
  const projectId = setting(env, "VERCEL_PROJECT_ID");
  const project = new URLSearchParams({ projectId, teamId });

  async function query({ start, end }: Window, metrics: Metrics, more: Query = {}) {
    if (wait) throw new Unread("Vercel asked us to wait with our questions");
    const url = `${API}/v1/observability/metrics?${new URLSearchParams({ teamId })}`;
    const asked = {
      scope: { ownerId: teamId, projectIds: [projectId] },
      timeRange: { start: iso(start), end: iso(end) },
      metrics: Object.fromEntries(
        Object.entries(metrics).map(([alias, filter]) => [
          alias,
          alias === "cpu"
            ? { metric: CPU, aggregation: "sum" }
            : { metric: METRIC, aggregation: "count", ...(filter && { filter }) },
        ]),
      ),
      ...more,
      ...(more.rowLimit && { orderBy: [{ metric: "count", direction: "desc" }] }),
    };
    const { body } = await ask("Vercel's traffic count", url, {
      ...post(token, asked),
      timeoutMs: 30_000,
    }).catch((error: unknown) => {
      // The rest of this run waits as well.
      if (error instanceof Unread && error.waitMs > 0) wait = true;
      throw error;
    });
    const answer = record(body, "Vercel's traffic count");
    const { excludedIntervals = [], sources = [] } = record(answer.meta ?? {}, "Vercel's notes");
    if (list(excludedIntervals, "Vercel's gaps").length > 0)
      throw new Unread("Vercel left a part of the time out of its count");
    const estimate = list(sources, "Vercel's sources").some(
      (source) => record(source, "a source of Vercel's").sampled === true,
    );
    return { answer, estimate };
  }

  async function rows(window: Window, metrics: Metrics, more: Query = {}) {
    const { answer, estimate } = await query(window, metrics, more);
    const found = list(answer.summary, "Vercel's summary").map((row) => {
      const { dimensions, values } = record(row, "a row of Vercel's");
      const [names, numbers] = [record(dimensions, "a row's names"), record(values, "its values")];
      return {
        named: (field: string) => (typeof names[field] === "string" ? names[field] : ""),
        value: (alias: string) => count(numbers[alias], "a row's count"),
      };
    });
    const cut = record(answer.pagination ?? {}, "Vercel's pages").hasMore === true;
    return { found, cut, estimate };
  }

  async function firewall(): Promise<Firewall> {
    const url = `${API}/v1/security/firewall/config/active?${project}`;
    const { body } = await ask("Vercel's firewall", url, { headers: bearer(token) });
    const config = record(body, "Vercel's firewall");
    const rules = list(config.rules, "the firewall's rules").map((value) => {
      const rule = record(value, "a firewall rule");
      return {
        id: word(rule.id, "a rule's id"),
        name: word(rule.name, "a rule's name"),
        active: rule.active === true,
        description: typeof rule.description === "string" ? rule.description : "",
        conditionGroup: rule.conditionGroup,
        action: rule.action,
      };
    });
    return { on: config.firewallEnabled === true, rules };
  }

  return {
    firewall,

    // What reached the site in the last half hour, and the newest quarter of it that Vercel has counted. Five minutes with
    // nothing at all, or under a tenth of the five before, are not counted yet: it then looks up to 15 minutes back.
    async pace(now: number): Promise<Pace> {
      const end = Math.floor(now / FIVE) * FIVE;
      const window = { start: end - 6 * FIVE, end };
      const asked = {
        count: "",
        visits: VISITS,
        bots: `${PASSED} AND (${BOT})`,
        apps: `${PASSED} AND (requestPath =~ "${EXEMPT}") AND (botName="")`,
      };
      const { answer } = await query(window, asked, { bucketSeconds: FIVE / 1_000 });
      const points = new Map(
        list(answer.series, "Vercel's series").map((value) => {
          const { timestamp, values } = record(value, "a point of Vercel's");
          return [Date.parse(word(timestamp, "a point's time")), record(values, "its values")];
        }),
      );
      const all = Array.from({ length: 6 }, (_, i) => {
        const start = window.start + i * FIVE;
        const values = points.get(start);
        // Minutes that Vercel has not counted come as null, as 0 or not at all.
        const read = (alias: string) =>
          values && values[alias] !== null ? count(values[alias], "a point's count") : 0;
        return {
          start,
          count: read("count"),
          visits: read("visits"),
          bots: read("bots"),
          apps: read("apps"),
        };
      });
      const counted = all.findLastIndex(
        (piece, i) => i >= 2 && piece.count > 0 && piece.count >= (all[i - 1]?.count ?? 0) / 10,
      );
      if (counted < 0) throw new Unread("Vercel has not counted the last 15 minutes");
      const quarter = all.slice(counted - 2, counted + 1);
      const sum = (part: "bots" | "apps") => quarter.reduce((more, piece) => more + piece[part], 0);
      return {
        quarter: { start: end - (8 - counted) * FIVE, end: end - (5 - counted) * FIVE },
        pieces: all.slice(0, counted + 1).map(({ start, visits }) => [start, visits]),
        bots: sum("bots"),
        apps: sum("apps"),
        late: 5 - counted,
      };
    },

    // `only`: a filter for a part of the requests.
    async counts(window: Window, only = ""): Promise<Counts> {
      const asked = { count: "", passed: PASSED, checked: CHECKED };
      const { found, estimate } = await rows(window, asked, only ? { filter: only } : {});
      const [row] = found;
      if (!row && !only) throw new Unread("Vercel counted no requests at all");
      const [every, passed, checked] = row
        ? [row.value("count"), row.value("passed"), row.value("checked")]
        : [0, 0, 0];
      return { passed, refused: every - passed, checked, estimate };
    },

    // The visits by fingerprint and by the system they name, counted by Vercel itself: however many names a program takes,
    // it stays one row. `least`: what the rows must add up to, by another count.
    async kinds(window: Window, least: number, ip = ""): Promise<Kind[]> {
      const none = `NOT ${says(PEOPLES)}`;
      const asked = Object.fromEntries(SYSTEMS.map((system) => [system, says(system)]));
      const { found, cut } = await rows(
        window,
        { count: "", none, ...asked },
        {
          groupBy: ["clientJa4Digest"],
          filter: ip ? `${VISITS} AND (clientIp:${quoted(ip)})` : VISITS,
          rowLimit: 500,
        },
      );
      const kinds = found.map(({ named, value }): Kind => ({
        ja4: named("clientJa4Digest"),
        count: value("count"),
        by: [
          ["", value("none")],
          ...SYSTEMS.map((system): [string, number] => [system, value(system)]),
        ],
      }));
      if (!cut && total(kinds.filter(({ ja4 }) => ja4 !== "")) < least)
        throw new Unread("Vercel did not say who makes the visits");
      return kinds;
    },

    // The browsers that made the most visits, by what they say and their fingerprint.
    async browsers(window: Window): Promise<Browser[]> {
      const { found } = await rows(
        window,
        { count: "" },
        {
          groupBy: ["clientUserAgent", "clientJa4Digest"],
          filter: `${VISITS} AND ${says("Chrome/")}`,
          rowLimit: 100,
        },
      );
      return found.map(({ named, value }) => ({
        says: named("clientUserAgent"),
        ja4: named("clientJa4Digest"),
        count: value("count"),
      }));
    },

    // The networks of the verified bots that had this fingerprint in the last 24 hours, refused ones as well.
    async botNetworks(ja4: string, now: number): Promise<string[]> {
      const { found } = await rows(
        lastDay(now),
        { count: "" },
        {
          groupBy: ["asnId"],
          filter: `(clientJa4Digest:${quoted(ja4)}) AND (${BOT})`,
          rowLimit: 75,
        },
      );
      return found.map(({ named }) => {
        if (!/^\d+$/.test(named("asnId")))
          throw new Unread("Vercel did not name the network of a verified bot");
        return named("asnId");
      });
    },

    async addresses(window: Window) {
      const { found } = await rows(
        window,
        { count: "" },
        {
          groupBy: ["clientIp", "botName"],
          filter: `${PASSED} AND ${NOT_EXEMPT} AND (clientIp!="127.0.0.1")`,
          rowLimit: 100,
        },
      );
      return found.map(({ named, value }) => ({
        ip: named("clientIp"),
        bot: named("botName"),
        count: value("count"),
      }));
    },

    // Whether a few pages take most of the visits, as after a post that everybody shares. `program`: whose visits are
    // counted by address, not everybody's.
    async pages(window: Window, program: Program | null): Promise<Pages> {
      const pages = `${VISITS} AND ${PAGES}`;
      const visits = program
        ? `${VISITS} AND (clientJa4Digest:${quoted(program.ja4)}) AND ${says(program.system)}`
        : VISITS;
      const whole = await rows(window, { count: pages, visits });
      const most = await rows(
        window,
        { count: "" },
        { groupBy: ["requestPath"], filter: pages, rowLimit: 20 },
      );
      const from = await rows(
        window,
        { count: "" },
        { groupBy: ["clientIp"], filter: visits, rowLimit: 500 },
      );
      const [row] = whole.found;
      if (!row || row.value("count") === 0 || most.found.length === 0)
        throw new Unread("Vercel did not say which pages are read");
      return {
        all: row.value("count"),
        top: most.found.reduce((sum, { value }) => sum + value("count"), 0),
        first: most.found[0]?.named("requestPath") ?? "",
        visits: row.value("visits"),
        addresses: leastAddresses(
          from.found.map(({ value }) => value("count")),
          from.cut ? row.value("visits") : 0,
        ),
      };
    },

    // The pages one program read, or everybody, and how many of those visits went to the 20 most read ones.
    async spread(window: Window, target: Target | null): Promise<Spread> {
      const filter = [VISITS, PAGES, ...(target ? [madeBy(target)] : [])].join(" AND ");
      const [whole, most, busiest] = await Promise.all([
        rows(window, { count: "" }, { filter }),
        rows(window, { count: "" }, { groupBy: ["requestPath"], filter, rowLimit: 20 }),
        rows(window, { count: "" }, { groupBy: ["clientIp"], filter, rowLimit: 1 }),
      ]);
      const sum = ({ found }: typeof whole) =>
        found.reduce((all, { value }) => all + value("count"), 0);
      const [all, top, one] = [sum(whole), sum(most), sum(busiest)];
      // Half an answer would look like a scraper that reads each page once.
      if (all === 0 || top === 0 || one === 0)
        throw new Unread("Vercel did not say which pages are read");
      return { all, top, one };
    },

    // How often this one got the "are you human" check in the last 24 hours: from Vercel's bot check, or from the check for
    // everybody.
    async checks(target: Target, now: number): Promise<number> {
      const asked = { count: 'wafAction =~ "^(challenge|challenge-failed|challenge-solved)$"' };
      const { found } = await rows(lastDay(now), asked, { filter: madeBy(target) });
      return found[0]?.value("count") ?? 0;
    },

    // Milliseconds that our server worked in the five minutes before the newest ones, which Vercel has counted by now.
    async cpu(now: number): Promise<number> {
      const end = Math.floor(now / FIVE) * FIVE - FIVE;
      const { found } = await rows({ start: end - FIVE, end }, { cpu: "" });
      return found[0]?.value("cpu") ?? 0;
    },

    // Changes one rule and reads the firewall again, to be sure that it holds.
    async setRule(rule: Rule, change: RuleChange): Promise<Firewall> {
      const value = { name: rule.name, ...change };
      const { headers, body } = post(token, { action: "rules.update", id: rule.id, value });
      const url = `${API}/v1/security/firewall/config?${project}`;
      await ask("Vercel's firewall", url, { method: "PATCH", headers, body });
      const after = await firewall();
      const now = after.rules.find(({ id }) => id === rule.id);
      if (
        now?.active !== change.active ||
        now.description !== change.description ||
        stepOf(now) !== stepOf(change) ||
        groupEnds(now) !== groupEnds(change)
      )
        throw new Unread(`Vercel's firewall did not take the change of ${rule.name}`);
      return after;
    },

    // A human check for every visitor. It ends by itself at Vercel, even if this Worker is gone by then.
    async checkEverybody(until: number): Promise<void> {
      const url = `${API}/v1/security/attack-mode?${new URLSearchParams({ teamId })}`;
      const asked = { projectId, attackModeEnabled: true, attackModeActiveUntil: until };
      const { body } = await ask("Vercel's Attack Mode", url, post(token, asked));
      if (record(body, "Vercel's Attack Mode").attackModeEnabled !== true)
        throw new Unread("Vercel's Attack Mode did not switch on");
    },
  };
}
