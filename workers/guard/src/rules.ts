import { DAY } from "./config";
import { isPeoples, PEOPLES, type Target } from "./decide";

// The guard's own two kinds of rule, made once by the owner and switched off (docs/guard.md). The firewall is the only
// record of what is blocked: the target is in a rule's conditions, the step in its action, the end in its description.
// "[guard] scraper 2" is one more of the same kind, for a second one on the same day.
const NAMES: Record<Target["kind"], string> = {
  scraper: "[guard] scraper",
  address: "[guard] address",
};
const BLOCK_MS = DAY;
const UNTIL = /^until (\d{4}-\d\d-\d\dT\d\d:\d\dZ): /;

// Callers that can't answer a check: AI apps, our daily run, the payment service, the extension, the links in our emails.
export const EXEMPT =
  "^/api/(mcp|cron/|billing/webhook|extension/|notifications/unsubscribe|company-alerts/(confirm|unsubscribe))";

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
};

const actionOf = ({ action }: Pick<Rule, "action">) =>
  (action as { mitigate?: { action?: unknown } } | null)?.mitigate?.action;

export function stepOf(rule: Pick<Rule, "action">): Step | null {
  if (actionOf(rule) === ACTIONS.check) return "check";
  return actionOf(rule) === ACTIONS.refuse ? "refuse" : null;
}

function targetOf(conditionGroup: unknown): Target | null {
  type Condition = { type?: unknown; op?: unknown; value?: unknown };
  const groups = conditionGroup as { conditions?: Condition[] }[] | null;
  const conditions = groups?.[0]?.conditions ?? [];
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
    isPeoples(target)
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

// The guard's rules behind one of the owner's that lets visits through: those visits never reach them.
export function behindBypass(firewall: Firewall): string[] {
  const { rules } = firewall;
  const bypass = rules.findIndex((rule) => rule.active && actionOf(rule) === "bypass");
  return bypass < 0
    ? []
    : ownRules(firewall)
        .filter((rule) => rules.indexOf(rule) > bypass)
        .map(({ name }) => name);
}

// A rule without an end time is one the guard has not used yet, or one somebody else switched on: it is left alone.
export function blocks(firewall: Firewall): Block[] {
  return ownRules(firewall).flatMap((rule) => {
    const until = Date.parse(UNTIL.exec(rule.description)?.[1] ?? "");
    const step = stepOf(rule);
    if (Number.isNaN(until) || !step) return [];
    const target = targetOf(rule.conditionGroup);
    return [{ rule, target, step, on: rule.active, since: until - BLOCK_MS, until }];
  });
}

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
  const until = new Date(now + BLOCK_MS).toISOString().slice(0, 16);
  const path = { type: "path", op: "re", neg: true, value: EXEMPT };
  return {
    active: true,
    description: `until ${until}Z: ${reason}`.slice(0, 256),
    conditionGroup: [{ conditions: [...conditionsFor(target, bots), path] }],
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
