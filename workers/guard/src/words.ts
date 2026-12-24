import { DAY } from "./config";
import { chromeOf, isPeoples, type Program, type Target } from "./decide";
import type { Step } from "./rules";
import type { Row } from "./services";
import type { Mail } from "./state";

// Every word the owner reads. Easy English, no technical word without what it means, numbers with commas.

type Words = Omit<Mail, "key">;

export const FIREWALL_URL =
  "https://vercel.com/d?to=%2F%5Bteam%5D%2F%5Bproject%5D%2Ffirewall&title=Go+to+Firewall";

const USAGE_URL = "https://vercel.com/d?to=%2F%5Bteam%5D%2F%7E%2Fusage&title=Go+to+Usage";
// The addresses that become links in an email, and what they are called there.
export const PAGES: [url: string, name: string][] = [
  [FIREWALL_URL, "Vercel's Firewall page"],
  [USAGE_URL, "Vercel's Usage page"],
];

export const NOT_TOLD = `Look here once a day: ${USAGE_URL} . Vercel tells no program how many ISR reads (free: 1,000,000 a month), ISR writes (200,000) and gigabytes sent (100) we have used. ISR is Vercel's store of finished pages.`;

// The two rows of the files at Cloudflare.
const runOnGitHub = (name: string) =>
  `To make them now: GitHub, Actions, "${name}", "Run workflow".`;
export const answersGone = `The files are gone, so every search costs a request to Vercel. ${runOnGitHub("Company pages")}`;
export const answersOld = `The daily run should make new ones every day. ${runOnGitHub("Company pages")}`;
export const jobFilesGone = `The site can't find its jobs. ${runOnGitHub("Daily")}`;
export const jobFilesOld = `Cloudflare deletes them after 72 hours, and then the site shows no jobs. ${runOnGitHub("Daily")}`;

export const number = (value: number) =>
  value.toLocaleString("en-US", { maximumFractionDigits: value < 10 ? 2 : 0 });

export const clock = (time: number) =>
  `${new Date(time).toLocaleString("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  })} India time`;

export const called = (target: Target): string => {
  if (target.kind === "address") return `the address ${target.ip}`;
  const old = chromeOf(target.system);
  if (old) return `browsers that say they are Chrome ${old}, all with the same kind of connection`;
  return isPeoples(target)
    ? `browsers that say "${target.system}", all with the same kind of connection`
    : "programs with the same kind of connection that name no phone, Windows or Mac (most often Linux)";
};

// Anybody can ask for any path, so of its text only letters, numbers, / and - are shown, and never a link.
const plain = (path: string) => path.replace(/[^\w/-]+/g, " ").slice(0, 40);

const undo = (rule: string) =>
  `To undo it: open ${FIREWALL_URL} , switch off the rule "${rule}" and press Publish. I leave it off.`;
const undoGroup = (rule: string, mark: string) =>
  `To undo it: open ${FIREWALL_URL} , then the rule "${rule}". Delete only the group with the path "${mark}" and press Publish. Leave the rule itself on. I don't put it back before its end.`;

const EVERYBODY_ELSE =
  "Everybody else notices nothing. Otto's own pages, free tools and sign-in stay open.";

export function blocked(
  target: Target,
  step: Step,
  seen: { count: number; of: number; period: string },
  rule: string,
  now: number,
  // Set when the block is a group in the owner's own rule.
  mark = "",
): Words {
  const howToUndo = mark ? undoGroup(rule, mark) : undo(rule);
  const scraper = target.kind === "scraper";
  const who = scraper ? "a scraper program" : "one address";
  const made = scraper
    ? `${number(seen.count)} of the ${number(seen.of)} requests in ${seen.period} came from ${called(target)}. Its fingerprint: ${target.ja4}. A scraper program copies our pages by itself, often from thousands of addresses at once.`
    : `${number(seen.count)} requests in ${seen.period} came from ${called(target)}. An address is one internet connection: a home, an office or a server.`;
  const old = scraper ? chromeOf(target.system) : null;
  const others = old
    ? `The few people who still have Chrome ${old} on the same system`
    : scraper
      ? `Real visitors with the same kind of browser${isPeoples(target) ? "" : " on Linux"}`
      : "Everybody on the same internet connection";
  const end = clock(now + DAY);
  if (step === "refuse")
    return {
      subject: `Otto: ${who} is now refused for 24 hours`,
      lines: [
        old
          ? `What happened: ${made} Chrome renews itself, so hardly anybody still has a version that old.`
          : `What happened: it got the "are you human" check and went on. ${made}`,
        `What I did: I refuse it until ${end}. Then I look again.`,
        `${others} can't open Otto until then. If a real person writes to you about it, undo it.`,
        EVERYBODY_ELSE,
        howToUndo,
      ],
    };
  const next =
    scraper && isPeoples(target)
      ? "What comes next: if it passes the check and goes on, I tell you. I never refuse it, because many real people use the same system."
      : "What comes next: if it passes the check and goes on, I refuse it for 24 hours.";
  return {
    subject: `Otto: ${who} now gets an "are you human" check`,
    lines: [
      `What happened: ${made}`,
      `What I did: I switched on the "are you human" check for it until ${end}.`,
      `${others} get the check too. A person passes it in a few seconds.`,
      next,
      EVERYBODY_ELSE,
      `You don't have to do anything. ${howToUndo}`,
    ],
  };
}

export const wouldHave = ({ subject, lines }: Words): Words => ({
  subject: `${subject.replace("Otto: ", "Otto (only watching): ")}, if blocking were on`,
  lines: [
    "I am only watching, so I changed nothing. With blocking on, I would have sent you this:",
    ...lines.slice(0, 2),
  ],
});

export const checkForEverybody = (
  passed: number,
  until: number,
  program: Program | null = null,
): Words => ({
  subject: 'Otto: every visitor gets an "are you human" check for 1 hour',
  lines: [
    program
      ? `What happened: ${number(passed)} requests in the last hour, most of them from ${called(program)}. On Vercel's free plan I can't check them alone. If they pass the check and go on, ${isPeoples(program) ? "I tell you: real people have the same browser, so I never refuse it" : "I refuse only them"}.`
      : `What happened: ${number(passed)} requests in the last hour, from many different visitors. No single program or address stands out.`,
    `What I did: until ${clock(until)} every visitor passes a short check first. People pass it in a few seconds, and Google and Bing are let through.`,
    "In that hour AI apps, the Chrome extension and the payment service's messages can be refused. The payment service sends its messages again later.",
    `The check ends by itself. To end it now: open ${FIREWALL_URL} , press the three dots at the top right, then "Disable Attack Mode".`,
  ],
});

export const isBack = (program: Program): Words => ({
  subject: "Otto: please look, a scraper goes on after the check",
  lines: [
    `What happened: ${number(program.count)} requests in the last hour came from ${called(program)}, and nearly each of them asked for another page. The "are you human" check for everybody is over, and it goes on.`,
    "I can't refuse it by myself, because real people have the same browser.",
    `What you can do: open ${FIREWALL_URL} , three dots at the top right, "Enable Attack Mode", 24 hours. Every visitor then passes the check first.`,
  ],
});

export const checkGoesOn = (): Words => ({
  subject: "Otto: the flood goes on after 4 hours, and so does the check",
  lines: [
    'Every visitor has had to pass the "are you human" check for 4 hours, and the flood is still there. I keep the check on while it stops the flood, and end it by myself after.',
    `To end it now: open ${FIREWALL_URL} , three dots at the top right, "Disable Attack Mode".`,
  ],
});

export const passesCheck = (what: string): Words => ({
  subject: "Otto: please look, this one gets past what I did",
  lines: [
    `What happened: after the "are you human" check or the refusal, most of the visits still come from ${what}.`,
    "Why I stop here: refusing more would shut out real people too.",
    "Our own daily limits still hold, so it can't copy the whole job list. If it goes on for hours, ask for help with the site's emergency rule.",
  ],
});

export const sharedAddress = (target: Target, count: number): Words => ({
  subject: "Otto: many people seem to share one address",
  lines: [
    `What happened: after the "are you human" check ${number(count)} more requests came from ${called(target)}. They come from normal phones and computers, so these can be hundreds of real people, for example all customers of one phone company.`,
    "What I did: nothing more. The check stays on for this address, and I refuse nobody there. Our own limits for each address still hold.",
  ],
});

// On the free plan nobody can get a check alone, and nobody is refused who has not had one.
export const busyAddress = (target: Target, count: number, people: boolean): Words => ({
  subject: "Otto: one address asks us very often",
  lines: [
    `What happened: ${number(count)} requests in 24 hours came from ${called(target)}.`,
    people
      ? "They come from normal phones and computers, so these can be many real people, for example all customers of one phone company. I refuse nobody there."
      : 'It has not had an "are you human" check yet, so I don\'t refuse it. I refuse it as soon as it has had one and goes on.',
    "What holds it now: Vercel's limit for each address, and our own daily limits.",
  ],
});

export const usageHigh = ({ name, used, limit }: Row): Words => ({
  subject: `Otto: a limit fills up fast: ${name}`,
  lines: [
    `What happened: ${used}. The limit is ${limit}.`,
    "Why it matters: past the limit of a free plan the service can stop, and the site with it.",
    "What I do: when one scraper or one address makes it, I stop that one and tell you in an email of its own. If no such email comes, it is our own work, like the daily run, or many real visitors.",
    `Where to look: ${USAGE_URL}`,
  ],
});

export const notVisitors = (bots: number, apps: number): Words => ({
  subject: `Otto: ${bots > apps ? "search engines and other known bots" : "AI apps"} ask us very often`,
  lines: [
    `What happened: in 15 minutes ${number(bots)} requests came from bots that Vercel knows, like Google's, and ${number(apps)} from AI apps and other programs that we let in.`,
    'I changed nothing: they can\'t pass an "are you human" check, so it would only shut them out. Our own daily limits hold them.',
  ],
});

export const manyVisitors = (
  passed: number,
  normal: number | null,
  first: string | null,
): Words => ({
  subject:
    first === null
      ? "Otto: the site is much busier than normal"
      : "Otto: many people open the same page",
  lines: [
    `What happened: ${number(passed)} requests in 15 minutes.${normal === null ? "" : ` A normal 15 minutes has ${number(normal)}.`}`,
    first === null
      ? "No single program or address stands out, so these may be real visitors. I changed nothing."
      : `Most of them open the same few pages, first of all "${plain(first)}". That looks like a shared link, so I changed nothing.`,
    "If the site is always this busy now, make FLOOR_15MIN and PANIC_HOUR higher (docs/guard.md).",
  ],
});

export const slowProgram = (program: Program, of: number): Words => ({
  subject: "Otto: one kind of browser made most of yesterday's visits",
  lines: [
    `${number(program.count)} of the ${number(of)} requests in 24 hours came from ${called(program)}, all with the same kind of connection.`,
    "It can be a scraper, or simply many people with the same browser. I can't tell them apart, so I changed nothing.",
  ],
});

export const noFreeRule = (target: Target): Words => ({
  subject: "Otto: please look, I have no rule left to stop this",
  lines: [
    `I wanted to stop ${called(target)}, but Vercel's firewall has no free place for it.`,
    'If you have "[guard]" rules, make one more, as in docs/guard.md, for example "[guard] scraper 7". If not, the rule that refuses scrapers is switched off or full.',
  ],
});

export const changeFailed = (target: Target): Words => ({
  subject: "Otto: please look, Vercel did not take my change",
  lines: [
    `I wanted to stop ${called(target)}, but Vercel's firewall did not take the change. I try again in 5 minutes.`,
    `If this email comes again, look at ${FIREWALL_URL} and check that the guard's Vercel key has not run out.`,
  ],
});

export const blind = (reason: string): Words => ({
  subject: "Otto: the guard can't see the site's traffic",
  lines: [
    `Three tries in a row failed. The last one: ${reason}.`,
    "Until it works again nobody is stopped by the guard. Blocks that are on still end, if Vercel answers. The limits inside our own site still work.",
    "Most often the Vercel key has run out: make a new one (docs/guard.md, step 2).",
  ],
});

export const ready = (): Words => ({
  subject: "Otto: blocking is on, and it works",
  lines: [
    "I wrote a block into Vercel's firewall and read it back. It could stop nobody, so no visitor noticed.",
    'From now on a scraper gets an "are you human" check first, and is refused only if it passes the check and goes on.',
  ],
});
