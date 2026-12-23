import { HOUR, MINUTE, type Numbers } from "./config";
import {
  busyAddresses,
  isLoud,
  isPeoples,
  isViral,
  kept,
  mainProgram,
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
  blockRule,
  blocks,
  changed,
  freeRule,
  type Block,
  type Firewall,
  type Rule,
  type Step,
} from "./rules";
import { note, tell, type State } from "./state";
import { lastDay, lastHour, VISITORS, type Counts, type Pace, type Vercel } from "./vercel";
import * as words from "./words";

// `save`: writes the state down now, and throws when it can't.
export type Run = {
  now: number;
  act: boolean;
  n: Numbers;
  state: State;
  save: () => Promise<void>;
};

export type Seen = { firewall: Firewall | null; day: Counts | null; problems: unknown[] };

// No visitor has this fingerprint.
const NOBODY: Target = { kind: "scraper", system: "", ja4: "t00d0000h0_000000000000_000000000000" };

// One look at the traffic, and at most one new block. `morning`: also at the whole day, for one that goes slowly.
export async function watch(
  { now, act, n, state, save }: Run,
  api: Vercel,
  morning: boolean,
): Promise<Seen> {
  let firewall = await api.firewall();
  let spare = true;
  let day: Counts | null = null;
  const problems: unknown[] = [];

  // One part that fails never keeps the others from running.
  async function part(run: () => Promise<void>): Promise<void> {
    try {
      await run();
    } catch (error) {
      problems.push(error);
    }
  }

  const heldBy = (target: Target) =>
    blocks(firewall).find((block) => block.until > now && sameTarget(block.target, target));

  const botsLike = async (target: Target) =>
    target.kind === "scraper" ? api.botNetworks(target.ja4, now) : [];

  async function set(rule: Rule, target: Target, step: Step, reason: string): Promise<void> {
    const change = blockRule(target, step, now, reason, await botsLike(target));
    firewall = await api.setRule(rule, change);
  }

  // False when no rule is left for it.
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
    const rule = held?.rule ?? freeRule(firewall, target.kind, now);
    if (!rule) {
      tell(state, now, "no-rule", words.noFreeRule(target));
      return false;
    }
    spare = false;
    const reason = `${step === "check" ? "human check" : "refused"}, ${seen.count} requests in ${seen.period}`;
    try {
      await set(rule, target, step, reason);
    } catch (error) {
      tell(state, now, "change-failed", words.changeFailed(target));
      throw error;
    }
    const what = target.kind === "scraper" ? words.called(target) : "one address";
    const did = step === "check" ? "human check for" : "refused";
    note(state, `${words.clock(now)}: ${did} ${what}, for 24 hours (rule "${rule.name}").`);
    tell(state, now, kind, words.blocked(target, step, seen, rule.name, now));
    return true;
  }

  // What one that got the check has done since, when it is still enough to be refused.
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
    // Hundreds of people can share one address, as with a phone company's. They pass the check and go on, too.
    tell(state, now, "address:shared", words.sharedAddress(target, of));
    return null;
  }

  async function atTheEnd(block: Block): Promise<void> {
    const { rule, target, step } = block;
    if (act && target) {
      // When Vercel can't say, the block ends as promised; the watch finds a scraper again.
      const seen = await goesOn(block).catch(() => null);
      if (seen) return void (await take(target, "refuse", seen, block));
      const only = `wafRuleId:"${rule.id}"`;
      const { refused } = await api.counts(lastHour(now), only).catch(() => ({ refused: 0 }));
      // People's own browsers meet the check once an hour each, so theirs always ends.
      const people = target.kind === "scraper" && isPeoples(target);
      if (refused >= n.STILL_BUSY_HOUR && !people) {
        await set(rule, target, step, `still ${refused} requests in its last hour`);
        return note(state, `${words.clock(now)}: "${rule.name}" stays on for 24 more hours.`);
      }
    }
    firewall = await api.setRule(rule, changed(rule, { active: false }));
    note(state, `${words.clock(now)}: "${rule.name}" has ended.`);
  }

  // Written down first: a check that the guard doesn't remember would be switched on again and again.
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
    // Its first minutes: the next run knows more.
    if (program && program.count < n.FLOOR_15MIN) return;
    const held = program ? heldBy(program) : undefined;
    // Who is held already, or is no person's browser, needs no look at the pages.
    const pages =
      program && (held || !isPeoples(program))
        ? null
        : await api.pages(lastHour(quarter.end), program);
    const viral = pages !== null && isViral(pages, n);
    let next = program && nextForProgram(program, held, quarter.start, viral);
    if (program && (next === "check" || next === "refuse")) {
      const seen = { count: program.count, of: visits, period: "15 minutes" };
      if (await take(program, next, seen, held)) return;
      next = null;
    }
    if (program && next === "passes")
      return tell(state, now, "passes", words.passesCheck(words.called(program)));
    const inHour = state.pieces
      .filter(([start]) => start >= quarter.end - HOUR)
      .reduce((sum, [, piece]) => sum + piece, 0);
    next ??= nextForNobody(inHour, viral, state.everybody, now, n);
    if (next === "viral" || (next === "busy" && !program)) {
      const first = next === "viral" ? (pages?.first ?? "") : null;
      return tell(state, now, "busy", words.manyVisitors(visits, state.normal, first));
    }
    if (next !== "everybody") return;
    const mail = words.checkForEverybody(inHour, now + HOUR);
    if (!act) return tell(state, now, "would:everybody", words.wouldHave(mail));
    if (!spare) return;
    spare = false;
    await checkEverybody(0);
    note(state, `${words.clock(now)}: human check for every visitor, for 1 hour.`);
    tell(state, now, "everybody", mail);
  }

  // Looked at just before it ends, so that it goes on without a gap.
  async function checkOfEverybody(loud: boolean): Promise<void> {
    const check = state.everybody;
    if (!check || check.over || now < check.until - 6 * MINUTE) return;
    // After a long silence: it has ended by itself, and Vercel may not know that hour any more.
    if (now > check.until + HOUR) {
      state.everybody = { ...check, over: true };
      return;
    }
    const window = { start: check.until - HOUR, end: Math.min(now, check.until) };
    const next = act
      ? nextForCheck(await api.counts(window, VISITORS), check.renewed, loud)
      : "ended";
    if (next === "renew") {
      await checkEverybody(check.renewed + 1);
      return note(
        state,
        `${words.clock(now)}: the check for every visitor goes on for 1 more hour.`,
      );
    }
    state.everybody = { ...check, over: true };
    if (next === "stop") tell(state, now, "everybody:stop", words.checkStops());
    if (next === "passes") tell(state, now, "passes", words.passesCheck("a crowd of visitors"));
  }

  for (const block of blocks(firewall)) {
    if (block.on && block.until <= now) await part(() => atTheEnd(block));
  }

  await part(async () => {
    const pace = await api.pace(now);
    state.late = Math.max(state.late, pace.late);
    if (morning || state.normal === null)
      state.normal = nextNormal(state.normal, normalQuarter(state.hours), n);
    const newest = pace.pieces.slice(-3).map(([, visits]) => visits);
    const loud = isLoud(newest, state.normal, n);
    if (loud) state.loudAt = now;
    remember(state, pace.pieces, now);
    // No check can sort these, so the owner hears of them and nobody else notices.
    if (pace.bots + pace.apps >= n.PANIC_HOUR / 4)
      tell(state, now, "others", words.notVisitors(pace.bots, pace.apps));
    await part(() => checkOfEverybody(loud));
    if (loud)
      await whoIsIt(
        pace,
        newest.reduce((sum, visits) => sum + visits, 0),
      );
  });

  // Once an hour. One new block a run, so when more are waiting the next run goes on.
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
        await take(target, held ? "refuse" : "check", seen, held);
      }
      state.addressHour = hour;
    });

  if (morning) {
    // One that stays under the five-minute numbers still shows in a whole day.
    await part(async () => {
      day = await api.counts(lastDay(now));
      const program = mainProgram(await api.kinds(lastDay(now), 0), n);
      if (!program || program.count < n.PROGRAM_DAY || heldBy(program)) return;
      if (isPeoples(program))
        return tell(state, now, "slow", words.slowProgram(program, day.passed));
      const seen = { count: program.count, of: day.passed, period: "24 hours" };
      await take(program, "check", seen);
    });
    // The two questions that only an attack asks: one that Vercel no longer answers must show before that.
    await part(async () => {
      await api.pages(lastDay(now), null);
      await botsLike(NOBODY);
    });
  }

  // Once, when blocking is switched on: a whole rule that stays switched off, so that no visitor notices, proves that a
  // real one will hold.
  if (!act) state.tried = false;
  else if (!state.tried && spare)
    await part(async () => {
      const rule = freeRule(firewall, "scraper", now);
      if (!rule || behindBypass(firewall).length > 0) return;
      const description = `ready, tried ${new Date(now).toISOString().slice(0, 16)}Z`;
      const real = blockRule(NOBODY, "check", now, "", await botsLike(NOBODY));
      firewall = await api.setRule(rule, { ...real, active: false, description });
      state.tried = true;
      tell(state, now, "ready", words.ready());
    });

  return { firewall, day, problems };
}

// Loud hours are left out of what is normal, or a flood nobody stopped would become normal after a few days.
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
