import { DAY } from "./config";
import { PEOPLES, sameTarget, type Target } from "./decide";

// The guard's own two kinds of rule, made once by the owner and switched off (docs/guard.md). The firewall is the only
// record of what is blocked: the target is in a rule's conditions, the step in its action, the end in its description.
// "[guard] scraper 2" is one more of the same kind, for a second one on the same day.
// Vercel's free plan has three rules, all of them the owner's. There the guard adds one group of conditions to the
// owner's rule that refuses, and takes it out again (sharedRule). It never changes the owner's own groups.
const NAMES: Record<Target["kind"], string> = {
  scraper: "[guard] scraper",
  address: "[guard] address",
};
export const BLOCK_MS = DAY;
const UNTIL = /^until (\d{4}-\d\d-\d\dT\d\d:\d\dZ): /;

// Callers that can't answer a check: AI apps, our daily run, the payment service, the extension, the links in our emails.
export const EXEMPT =
  "^/api/((mcp|billing/webhook|notifications/unsubscribe|company-alerts/(confirm|unsubscribe))(/|$)|(cron|extension)/)";

const NOT_EXEMPT = { type: "path", op: "re", neg: true, value: EXEMPT };

// The human check always comes first; a refusal only follows when the same one passes it and goes on.
export type Step = "check" | "refuse";
const ACTIONS: Record<Step, string> = { check: "challenge", refuse: "deny" };

export type Rule = {
  id: string;
  name: string;
  active: boolean;
  description: string;
  conditionGroup: unknown;
  action: unknown;
};
export type RuleChange = Omit<Rule, "id" | "name">;
export type Firewall = { on: boolean; rules: Rule[] };

// `on`: false when the owner switched it off before its end, which the guard respects until then.
export type Block = {
  rule: Rule;
  target: Target | null;
  step: Step;
  on: boolean;
  since: number;
  until: number;
  // Whether it is a group in the owner's rule, not a rule of the guard's own.
  shared: boolean;
};

const actionOf = ({ action }: Pick<Rule, "action">) =>
  (action as { mitigate?: { action?: unknown } } | null)?.mitigate?.action;

export function stepOf(rule: Pick<Rule, "action">): Step | null {
  if (actionOf(rule) === ACTIONS.check) return "check";
  return actionOf(rule) === ACTIONS.refuse ? "refuse" : null;
}

type Condition = { type?: unknown; op?: unknown; neg?: unknown; value?: unknown };
type Group = { conditions?: Condition[] };
const groupsOf = ({ conditionGroup }: Pick<Rule, "conditionGroup">): Group[] =>
  Array.isArray(conditionGroup) ? (conditionGroup as Group[]) : [];

// "Not this path", which nobody asks for: always true. It marks a group as the guard's and says when it ends.
const MARK = /^\/guard-until-(\d{4}-\d\d-\d\dT\d\d:\d\dZ)$/;
const minuteOf = (time: number) => `${new Date(time).toISOString().slice(0, 16)}Z`;
export const markOf = (until: number) => `/guard-until-${minuteOf(until)}`;

function endOf({ conditions = [] }: Group): number | null {
  for (const { type, neg, value } of conditions) {
    const until = type === "path" && neg === true ? MARK.exec(String(value))?.[1] : undefined;
    if (until) return Date.parse(until);
  }
  return null;
}

// What must be the same after a change: how many groups a rule has, and when the guard's own ones end.
export const groupEnds = (rule: Pick<Rule, "conditionGroup">): string =>
  groupsOf(rule).map(endOf).join();

function targetOf({ conditions = [] }: Group): Target | null {
  const value = (type: string, op: string) =>
    conditions.find((condition) => condition.type === type && condition.op === op)?.value;
  const ip = value("ip_address", "eq");
  const ja4 = value("ja4_digest", "eq");
  const system = value("user_agent", "sub") ?? "";
  if (typeof ip === "string") return { kind: "address", ip };
  if (typeof ja4 === "string" && typeof system === "string")
    return { kind: "scraper", system, ja4 };
  return null;
}

// The networks of Google and Microsoft. A name and a fingerprint can be copied, a network can't. (Vercel's own condition
// for a verified bot needs its Priority plan.)
const ENGINES = ["15169", "8075"];

// Three conditions of a scraper's rule can't be left out: its fingerprint; which system it names, or that it names none
// that people use; and no network of a search engine or of another verified bot with the same fingerprint (`bots`).
function conditionsFor(target: Target, bots: string[]): object[] {
  if (target.kind === "address") return [{ type: "ip_address", op: "eq", value: target.ip }];
  // Vercel takes 75 values in one condition.
  const networks = [...new Set([...ENGINES, ...bots])].slice(0, 75);
  return [
    target.system !== ""
      ? { type: "user_agent", op: "sub", value: target.system }
      : { type: "user_agent", op: "re", neg: true, value: PEOPLES },
    { type: "ja4_digest", op: "eq", value: target.ja4 },
    { type: "geo_as_number", op: "inc", neg: true, value: networks },
  ];
}

export const guardRules = ({ rules }: Firewall, kind: Target["kind"]): Rule[] =>
  rules.filter(({ name }) => name === NAMES[kind] || name.startsWith(`${NAMES[kind]} `));

export const ownRules = (firewall: Firewall): Rule[] => [
  ...guardRules(firewall, "scraper"),
  ...guardRules(firewall, "address"),
];

// The owner's rule that checks or refuses, where the guard has no rules of its own. What it does to those in it is all the
// guard can do there: a rule that checks can take people's browsers too, as a person passes.
export const sharedRule = (firewall: Firewall): Rule | null =>
  ownRules(firewall).length > 0
    ? null
    : (firewall.rules.find((rule) => rule.active && stepOf(rule) !== null) ?? null);

// The guard's rules behind one of the owner's that lets visits through: those visits never reach them.
export function behindBypass(firewall: Firewall): string[] {
  const { rules } = firewall;
  const bypass = rules.findIndex((rule) => rule.active && actionOf(rule) === "bypass");
  const shared = sharedRule(firewall);
  return bypass < 0
    ? []
    : [...ownRules(firewall), ...(shared ? [shared] : [])]
        .filter((rule) => rules.indexOf(rule) > bypass)
        .map(({ name }) => name);
}

// A rule without an end time is one the guard has not used yet, or one somebody else switched on: it is left alone.
export function blocks(firewall: Firewall): Block[] {
  const own = ownRules(firewall);
  const block = (rule: Rule, group: Group, step: Step, until: number, shared: boolean): Block => ({
    rule,
    target: targetOf(group),
    step,
    on: rule.active,
    since: until - BLOCK_MS,
    until,
    shared,
  });
  return [
    ...own.flatMap((rule) => {
      const until = Date.parse(UNTIL.exec(rule.description)?.[1] ?? "");
      const step = stepOf(rule);
      if (Number.isNaN(until) || !step) return [];
      return [block(rule, groupsOf(rule)[0] ?? {}, step, until, false)];
    }),
    ...firewall.rules
      .filter((rule) => !own.includes(rule))
      .flatMap((rule) =>
        groupsOf(rule).flatMap((group) => {
          const until = endOf(group);
          return until === null ? [] : [block(rule, group, stepOf(rule) ?? "refuse", until, true)];
        }),
      ),
  ];
}

// Vercel takes 25 groups in one rule.
const MOST_GROUPS = 25;

// The owner's rule with one group more. The same target's older group goes. Null when the rule is full.
export function withGroup(
  rule: Rule,
  target: Target,
  until: number,
  bots: string[],
): RuleChange | null {
  const others = groupsOf(rule).filter(
    (group) => endOf(group) === null || !sameTarget(targetOf(group), target),
  );
  if (others.length >= MOST_GROUPS) return null;
  const mark = { type: "path", op: "eq", neg: true, value: markOf(until) };
  const group = { conditions: [...conditionsFor(target, bots), NOT_EXEMPT, mark] };
  return changed(rule, { conditionGroup: [...others, group] });
}

// Without the guard's groups that are over. The owner's own have no end.
export const withoutEnded = (rule: Rule, now: number): RuleChange =>
  changed(rule, {
    conditionGroup: groupsOf(rule).filter((group) => (endOf(group) ?? Infinity) > now),
  });

export function freeRule(firewall: Firewall, kind: Target["kind"], now: number): Rule | null {
  const taken = blocks(firewall).filter(({ until }) => until > now);
  const free = guardRules(firewall, kind).find(
    (rule) => !rule.active && !taken.some((block) => block.rule.id === rule.id),
  );
  return free ?? null;
}

export function blockRule(
  target: Target,
  step: Step,
  now: number,
  reason: string,
  bots: string[],
): RuleChange {
  return {
    active: true,
    description: `until ${minuteOf(now + BLOCK_MS)}: ${reason}`.slice(0, 256),
    conditionGroup: [{ conditions: [...conditionsFor(target, bots), NOT_EXEMPT] }],
    action: { mitigate: { action: ACTIONS[step] } },
  };
}

export const changed = (rule: Rule, change: Partial<RuleChange>): RuleChange => ({
  active: rule.active,
  description: rule.description,
  conditionGroup: rule.conditionGroup,
  action: rule.action,
  ...change,
});
