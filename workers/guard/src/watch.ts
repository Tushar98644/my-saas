import { DAY, HOUR, MINUTE, type Env, type Numbers } from "./config";
import {
  busyAddresses,
  isLoud,
  isPeoples,
  isViral,
  kept,
  programsOf,
  mainProgram,
  oldBrowsers,
  readsOn,
  type Browser,
  type Kind,
  type Program,
  nextForCheck,
  nextForNobody,
  nextForProgram,
  nextNormal,
  normalQuarter,
  sameTarget,
  total,
  type Target,
} from "./decide";
import {
  behindBypass,
  BLOCK_MS,
  blockRule,
  blocks,
  changed,
  freeRule,
  markOf,
  sharedRule,
  stepOf,
  withGroup,
  withoutEnded,
  type Block,
  type Firewall,
  type Rule,
  type RuleChange,
  type Step,
} from "./rules";
import { Unread } from "./http";
import { note, tell, type State } from "./state";
import { cloudflare, cpuRow, limitRow, supabase } from "./services";
import { lastDay, lastHour, madeBy, VISITORS, type Counts, type Pace, type Vercel } from "./vercel";
import * as words from "./words";

export type Run = {
  now: number;
  act: boolean;
  n: Numbers;
  state: State;
  save: () => Promise<void>;
};

export type Seen = { firewall: Firewall | null; day: Counts | null; problems: unknown[] };

const NOBODY: Target = { kind: "scraper", system: "", ja4: "t00d0000h0_000000000000_000000000000" };

// So many checks from one kind of program are its own, not a stranger's on the same connection.
const CHECKS = 10;

const UPLOADS = `${VISITORS} AND (requestPath =~ "^/api/(import|check|transcribe)$")`;

export async function watch(
  { now, act, n, state, save }: Run,
  api: Vercel,
  daily: boolean,
  env: Env,
): Promise<Seen> {
  let firewall = await api.firewall();
  let spare = true;
  let day: Counts | null = null;
  const problems: unknown[] = [];

  async function part(run: () => Promise<void>): Promise<void> {
    try {
      await run();
    } catch (error) {
      problems.push(error);
    }
  }

  const heldBy = (target: Target) =>
    [...blocks(firewall), ...letGo()].find(
      (block) => block.until > now && sameTarget(block.target, target),
    );

  // What the owner has taken out of the shared rule before its end stays out until then.
  function letGo(): Block[] {
    const rule = sharedRule(firewall);
    const on = blocks(firewall);
    return state.refused.flatMap(({ target, until }) =>
      !rule || on.some((block) => sameTarget(block.target, target))
        ? []
        : [
            {
              rule,
              target,
              step: stepOf(rule) ?? "refuse",
              on: false,
              since: until - BLOCK_MS,
              until,
              shared: true,
            },
          ],
    );
  }

  const botsLike = async (target: Target) =>
    target.kind === "scraper" ? api.botNetworks(target.ja4, now) : [];

  async function set(rule: Rule, target: Target, step: Step, reason: string): Promise<void> {
    const change = blockRule(target, step, now, reason, await botsLike(target));
    firewall = await api.setRule(rule, change);
  }

  // The owner may have changed the rule since this run began, so it is read again just before.
  async function share(id: string, change: (rule: Rule) => RuleChange | null): Promise<void> {
    firewall = await api.firewall();
    const rule = firewall.rules.find((one) => one.id === id);
    const next = rule && change(rule);
    if (!rule || !next) throw new Unread("the rule that refuses scrapers is gone or full");
    firewall = await api.setRule(rule, next);
  }

  async function refuseShared({ id }: Rule, target: Target): Promise<void> {
    const until = now + BLOCK_MS;
    const bots = await botsLike(target);
    await share(id, (rule) => withGroup(rule, target, until, bots));
    const others = state.refused.filter(
      (one) => one.until > now && !sameTarget(one.target, target),
    );
    state.refused = [...others, { target, until }];
  }

  // Refuses only who got a check in the last day. Null: none yet, or people use the same browser.
  async function possible(target: Target, step: Step, from: number): Promise<Step | "wait" | null> {
    const shared = sharedRule(firewall);
    if (!shared) return step;
    if (stepOf(shared) === "check") return step === "check" ? "check" : null;
    if (target.kind === "scraper" && isPeoples(target)) return null;
    const check = state.everybody;
    if (check && now < check.until && from < check.until - HOUR) return "wait";
    const checks = await api.checks(target, now);
    return checks >= (target.kind === "address" ? 1 : CHECKS) ? "refuse" : null;
  }

  async function take(
    target: Target,
    step: Step,
    seen: { count: number; of: number; period: string },
    held?: Block,
  ): Promise<boolean> {
    const kind = `${target.kind}:${step}`;
    if (!act) {
      const mail = words.blocked(target, step, seen, "", now);
      tell(state, now, `would:${kind}`, words.wouldHave(mail));
      return true;
    }
    if (!spare) return true;
    const shared = sharedRule(firewall);
    const rule = held?.rule ?? shared ?? freeRule(firewall, target.kind, now);
    if (!rule) {
      tell(state, now, "no-rule", words.noFreeRule(target));
      return false;
    }
    spare = false;
    const reason = `${step === "check" ? "human check" : "refused"}, ${seen.count} requests in ${seen.period}`;
    try {
      await (shared ? refuseShared(rule, target) : set(rule, target, step, reason));
    } catch (error) {
      tell(state, now, "change-failed", words.changeFailed(target));
      throw error;
    }
    const what = target.kind === "scraper" ? words.called(target) : "one address";
    const did = step === "check" ? "human check for" : "refused";
    note(state, `${words.clock(now)}: ${did} ${what}, for 24 hours (rule "${rule.name}").`);
    const mark = shared ? markOf(now + BLOCK_MS) : "";
    tell(state, now, `${kind}:${now}`, words.blocked(target, step, seen, rule.name, now, mark));
    return true;
  }

  async function goesOn({ target, step, since }: Block) {
    if (!target || step !== "check") return null;
    const window = { start: Math.max(since, lastDay(now).start), end: now };
    const address = target.kind === "address";
    if (!address && isPeoples(target)) return null;
    const kinds = await api.kinds(window, 0, address ? target.ip : "");
    const [program, of] = [mainProgram(kinds, n), total(kinds)];
    const period = "the time since the check";
    if (!address)
      return program && sameTarget(target, program) && program.count >= n.PROGRAM_DAY
        ? { count: program.count, of, period }
        : null;
    if (of < n.ADDRESS_DAY) return null;
    if (program && !isPeoples(program)) return { count: of, of, period };
    // Hundreds of people can share one address, as with a phone company's.
    tell(state, now, "address:shared", words.sharedAddress(target, of));
    return null;
  }

  async function atTheEnd(block: Block): Promise<void> {
    const { rule, target, step, shared } = block;
    if (act && target) {
      const seen = await goesOn(block).catch(() => null);
      if (seen) return void (await take(target, "refuse", seen, block));
      const only = `wafRuleId:"${rule.id}"${shared ? ` AND ${madeBy(target)}` : ""}`;
      const { refused } = await api.counts(lastHour(now), only).catch(() => ({ refused: 0 }));
      // People's own browsers meet the check once an hour each, so theirs always ends.
      const people = target.kind === "scraper" && isPeoples(target);
      if (refused >= n.STILL_BUSY_HOUR && !people) {
        const reason = `still ${refused} requests in its last hour`;
        await (shared ? refuseShared(rule, target) : set(rule, target, step, reason));
        return note(state, `${words.clock(now)}: "${rule.name}" stays on for 24 more hours.`);
      }
    }
    if (shared) await share(rule.id, (fresh) => withoutEnded(fresh, now));
    else firewall = await api.setRule(rule, changed(rule, { active: false }));
    note(state, `${words.clock(now)}: "${rule.name}" has ended.`);
  }

  // Saved first: a check that the guard doesn't remember would be switched on again and again.
  async function checkEverybody(renewed: number): Promise<void> {
    const before = state.everybody;
    const until = now + HOUR;
    state.everybody = { until, renewed, over: false };
    try {
      await save();
      await api.checkEverybody(until);
    } catch (error) {
      state.everybody = before;
      throw error;
    }
  }

  async function whoIsIt({ quarter }: Pace, visits: number): Promise<void> {
    const program = mainProgram(await api.kinds(quarter, visits / 2), n);
    if (program && program.count < n.FLOOR_15MIN) return;
    const held = program ? heldBy(program) : undefined;
    const pages =
      program && (held || !isPeoples(program))
        ? null
        : await api.pages(lastHour(quarter.end), program);
    const viral = pages !== null && isViral(pages, n);
    let next = program && nextForProgram(program, held, quarter.start, viral);
    let unchecked = false;
    if (program && (next === "check" || next === "refuse")) {
      const step = await possible(program, next, quarter.start);
      if (step === "wait") return;
      const seen = { count: program.count, of: visits, period: "15 minutes" };
      if (step && (await take(program, step, seen, held))) return;
      unchecked = step === null && !isPeoples(program);
      next = null;
    }
    if (program && next === "passes")
      return tell(state, now, "passes", words.passesCheck(words.called(program)));
    const inHour = state.pieces
      .filter(([start]) => start >= quarter.end - HOUR)
      .reduce((sum, [, piece]) => sum + piece, 0);
    const pace = unchecked ? Math.max(inHour, n.PANIC_HOUR) : inHour;
    next ??= nextForNobody(pace, viral, state.everybody, now, n);
    if (next === "viral" || (next === "busy" && !program)) {
      const first = next === "viral" ? (pages?.first ?? "") : null;
      return tell(state, now, "busy", words.manyVisitors(visits, state.normal, first));
    }
    if (next !== "everybody") return;
    await everybodyFor(inHour, unchecked ? program : null);
  }

  async function everybodyFor(inHour: number, program: Program | null): Promise<void> {
    const mail = words.checkForEverybody(inHour, now + HOUR, program);
    if (!act) return tell(state, now, "would:everybody", words.wouldHave(mail));
    if (!spare) return;
    spare = false;
    await checkEverybody(0);
    note(state, `${words.clock(now)}: human check for every visitor, for 1 hour.`);
    tell(state, now, "everybody", mail);
  }

  async function checkOfEverybody(loud: boolean, pace: number): Promise<void> {
    const check = state.everybody;
    if (!check || check.over || now < check.until - 6 * MINUTE) return;
    if (now > check.until + HOUR) {
      state.everybody = { ...check, over: true };
      return;
    }
    const window = { start: check.until - HOUR, end: Math.min(now, check.until) };
    let next = act ? nextForCheck(await api.counts(window, VISITORS), loud, pace, n) : "ended";
    // A person passes the check on a page, never as a file is sent.
    if (act && next === "ended") {
      const sent = await api.counts(window, UPLOADS);
      if (sent.checked > Math.max(sent.passed, n.UPLOADS_DAY / 24)) next = "renew";
    }
    if (next === "renew") {
      await checkEverybody(check.renewed + 1);
      if (check.renewed % 24 === 3) tell(state, now, "everybody:on", words.checkGoesOn());
      return note(
        state,
        `${words.clock(now)}: the check for every visitor goes on for 1 more hour.`,
      );
    }
    state.everybody = { ...check, over: true, helped: next !== "passes" };
    if (next === "passes") tell(state, now, "passes", words.passesCheck("a crowd of visitors"));
  }

  async function checkAll(inHour: number, program: Program | null = null): Promise<boolean> {
    if (nextForNobody(n.PANIC_HOUR, false, state.everybody, now, n) !== "everybody") return false;
    await everybodyFor(inHour, program);
    return true;
  }

  const notHeld = (kinds: Kind[]) =>
    total(kinds) - total(programsOf(kinds).filter((one) => heldBy(one)));

  async function room(kinds: Kind[]): Promise<void> {
    if (programsOf(kinds).length === 0) return;
    const day = notHeld(kinds);
    const used = state.days.reduce((all, [, passed]) => all + passed, 0);
    // A tenth of what is left, three times an even share: the month's last tenth is never reached.
    const most = Math.max(0, 0.9 * n.VERCEL_REQUESTS_MONTH - used) / 10;
    const least = Math.min(most, n.ALL_DAY);
    if (day < least) return;
    const hour = lastHour(now);
    const lately = await api.kinds(hour, 0);
    const passed = notHeld(lately);
    if (passed < least / 24) return;
    const others = total(lately) - passed;
    if (day < most && (others > passed || !readsOn(await api.spread(hour, null), least / 24)))
      return;
    await checkAll(passed);
  }

  // Each file may have 4.4 MB, and the free plan carries 10 GB a month, refused ones too.
  async function uploads(): Promise<void> {
    if ((await api.counts(lastDay(now), UPLOADS)).passed < n.UPLOADS_DAY) return;
    const { passed } = await api.counts(lastHour(now), UPLOADS);
    if (passed >= n.UPLOADS_DAY / 24) await checkAll(passed);
  }

  async function wholeDay(): Promise<void> {
    const kinds = await api.kinds(lastDay(now), 0);
    if (!(await slowOne(kinds))) await room(kinds);
  }

  async function slowOne(kinds: Kind[]): Promise<boolean> {
    const [biggest, main] = [programsOf(kinds)[0], mainProgram(kinds, n)];
    const program = main && main.count >= n.PROGRAM_DAY ? main : biggest;
    if (!program || program.count < n.SLOW_DAY || heldBy(program)) return false;
    const reads = readsOn(await api.spread(lastDay(now), program), n.SLOW_DAY);
    const large = program === main && program.count >= n.PROGRAM_DAY;
    if (!reads && !large) return false;
    const step = isPeoples(program) && !reads ? null : await possible(program, "check", now);
    const seen = { count: program.count, of: total(kinds), period: "24 hours" };
    if (step && step !== "wait") return take(program, step, seen);
    if (large && (daily || !isPeoples(program)))
      tell(state, now, "slow", words.slowProgram(program, seen.of));
    return false;
  }

  // Refused at once: Vercel's bot check has let it through, and no person's visits come near this.
  async function oldOnes(browsers: Browser[], least: number, period: string): Promise<boolean> {
    for (const browser of oldBrowsers(browsers, now, least)) {
      if (heldBy(browser)) continue;
      const lately = { start: now - 15 * MINUTE, end: now };
      if ((await api.counts(lately, madeBy(browser))).passed < 10) continue;
      if (act && !spare) return false;
      const shared = sharedRule(firewall);
      const step = (shared && stepOf(shared)) ?? "check";
      const seen = { count: browser.count, of: total(browsers), period };
      if (!(await take(browser, step, seen))) return true;
    }
    return true;
  }

  async function perMinute(): Promise<void> {
    const hour = lastHour(now);
    if (!(await oldOnes(await api.browsers(hour), n.OLD_BROWSER_MINUTE * 60, "1 hour"))) return;
    const kinds = await api.kinds(hour, 0);
    const programs = programsOf(kinds);
    const [program] = programs;
    if (!program || program.count < n.PROGRAM_MINUTE * 60 || heldBy(program)) {
      const least = n.ALL_MINUTE * 60;
      const others = programs.filter((one) => !heldBy(one));
      if (total(others) < Math.max(least, total(kinds) / 2)) return;
      if (!readsOn(await api.spread(hour, null), least)) return;
      return void (await checkAll(total(kinds)));
    }
    if (!readsOn(await api.spread(hour, program), n.PROGRAM_MINUTE * 60)) return;
    const step = await possible(program, "check", hour.start);
    if (step === "wait") return;
    const seen = { count: program.count, of: total(kinds), period: "1 hour" };
    if (step) return void (await take(program, step, seen));
    if (await checkAll(seen.of, program)) return;
    if (state.everybody && now >= state.everybody.until + HOUR)
      tell(state, now, "back", words.isBack(program));
  }

  async function usage(): Promise<void> {
    const { passed } = await api.counts(lastDay(now));
    const requests = limitRow("Vercel: requests", passed, n.VERCEL_REQUESTS_MONTH, {
      day: passed,
      share: 1 / 30,
    });
    const read = (service: string, rows: ReturnType<typeof supabase>) =>
      rows.catch((error: unknown) => {
        console.warn(`guard: ${service}: ${String(error)}`);
        return [];
      });
    const services = await Promise.all([
      read("Supabase", supabase(env, now, n)),
      read("R2", cloudflare(env, now, n)),
    ]);
    for (const row of [requests, cpuRow(state, n), ...services.flat()])
      if (row.alarm) tell(state, now, `usage:${row.name}`, words.usageHigh(row), DAY);
  }

  state.refused = state.refused.filter(({ until }) => until > now);
  for (const block of blocks(firewall)) {
    if (block.on && block.until <= now) await part(() => atTheEnd(block));
  }

  await part(async () => {
    const pace = await api.pace(now);
    state.late = Math.max(state.late, pace.late);
    if (daily || state.normal === null)
      state.normal = nextNormal(state.normal, normalQuarter(state.hours), n);
    const newest = pace.pieces.slice(-3).map(([, visits]) => visits);
    const loud = isLoud(newest, state.normal, n);
    if (loud) state.loudAt = now;
    remember(state, pace.pieces, now);
    if (pace.bots + pace.apps >= n.PANIC_HOUR / 4)
      tell(state, now, "others", words.notVisitors(pace.bots, pace.apps));
    const quarter = newest.reduce((sum, visits) => sum + visits, 0);
    await part(() => checkOfEverybody(loud, 4 * quarter));
    if (loud) await whoIsIt(pace, quarter);
  });

  await part(async () => {
    const ms = await api.cpu(now);
    const hour = Math.floor(now / HOUR) * HOUR;
    state.cpuHours = added(kept(state.cpuHours, now, 1), hour, ms);
    state.cpuDays = added(kept(state.cpuDays, now, 30), Math.floor(now / DAY) * DAY, ms);
  });

  const hour = Math.floor(now / HOUR) * HOUR;
  if (state.addressHour !== hour)
    await part(async () => {
      for (const { ip, count } of busyAddresses(await api.addresses(lastDay(now)), n)) {
        const target: Target = { kind: "address", ip };
        const held = heldBy(target);
        if (held && (!held.on || held.step === "refuse")) continue;
        const seen = held ? await goesOn(held) : { count, of: count, period: "24 hours" };
        if (!seen) continue;
        if (act && !spare) return;
        const next = held ? "refuse" : "check";
        const program =
          sharedRule(firewall) && mainProgram(await api.kinds(lastDay(now), 0, ip), n);
        const people = program !== null && isPeoples(program);
        const mine = sharedRule(firewall);
        const step =
          people && mine && stepOf(mine) === "refuse" ? null : await possible(target, next, now);
        if (!step || step === "wait") {
          tell(state, now, "address:busy", words.busyAddress(target, count, people));
          continue;
        }
        await take(target, step, seen, held);
      }
      state.addressHour = hour;
    });
  if (state.browserHour !== hour)
    await part(async () => {
      const browsers = await api.browsers(lastDay(now));
      if (await oldOnes(browsers, n.OLD_BROWSER_DAY, "24 hours")) state.browserHour = hour;
    });
  await part(perMinute);
  await part(uploads);
  if (state.programHour !== hour)
    await part(async () => {
      if (act && !spare) return;
      await wholeDay();
      state.programHour = hour;
    });
  if (state.usageHour !== hour)
    await part(async () => {
      state.usageHour = hour;
      await usage();
    });

  if (daily) {
    await part(async () => {
      day = await api.counts(lastDay(now));
    });
    // Asked in quiet times too: a question Vercel no longer answers must show before an attack.
    await part(async () => {
      await api.pages(lastDay(now), null);
      await botsLike(NOBODY);
    });
  }

  // Tried once with a whole rule that stays switched off: it proves that a real one will hold.
  if (!act) state.tried = false;
  else if (!state.tried && spare)
    await part(async () => {
      if (behindBypass(firewall).length > 0) return;
      const shared = sharedRule(firewall);
      if (shared) {
        await share(shared.id, (rule) => withGroup(rule, NOBODY, now, []));
        await share(shared.id, (rule) => withoutEnded(rule, now));
        state.tried = true;
        return tell(state, now, "ready", words.ready());
      }
      const rule = freeRule(firewall, "scraper", now);
      if (!rule) return;
      const description = `ready, tried ${new Date(now).toISOString().slice(0, 16)}Z`;
      const real = blockRule(NOBODY, "check", now, "", await botsLike(NOBODY));
      firewall = await api.setRule(rule, { ...real, active: false, description });
      state.tried = true;
      tell(state, now, "ready", words.ready());
    });

  return { firewall, day, problems };
}

const added = (entries: [number, number][], start: number, ms: number): [number, number][] => [
  ...entries.filter(([at]) => at !== start),
  [start, ms + (entries.find(([at]) => at === start)?.[1] ?? 0)],
];

// Loud hours are left out, or a flood nobody stopped would become normal after a few days.
function remember(state: State, pieces: [number, number][], now: number): void {
  const all = new Map([...state.pieces, ...pieces]);
  state.pieces = [...all].sort(([a], [b]) => a - b).slice(-15);
  const hour = Math.floor(now / HOUR) * HOUR - HOUR;
  const inHour = state.pieces.filter(([start]) => start >= hour && start < hour + HOUR);
  const known = state.hours.some(([start]) => start === hour);
  if (known || inHour.length < 12 || state.loudAt >= hour) return;
  const passed = inHour.reduce((sum, [, piece]) => sum + piece, 0);
  state.hours = [...kept(state.hours, now, 7), [hour, passed]];
}
