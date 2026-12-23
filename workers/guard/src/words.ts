import { DAY } from "./config";
import { isPeoples, type Program, type Target } from "./decide";
import type { Step } from "./rules";
import type { Mail } from "./state";

// Every word the owner reads. Easy English, no technical word without what it means, numbers with commas.

type Words = Omit<Mail, "key">;

export const FIREWALL_URL =
  "https://vercel.com/d?to=%2F%5Bteam%5D%2F%5Bproject%5D%2Ffirewall&title=Go+to+Firewall";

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
  return isPeoples(target)
    ? `browsers that say "${target.system}", all with the same kind of connection`
    : "programs with the same kind of connection that name no phone, Windows or Mac (most often Linux)";
};

// Anybody can ask for any path, so of its text only letters, numbers, / and - are shown, and never a link.
const plain = (path: string) => path.replace(/[^\w/-]+/g, " ").slice(0, 40);

const undo = (rule: string) =>
  `To undo it: open ${FIREWALL_URL} , switch off the rule "${rule}" and press Publish. I leave it off.`;

const EVERYBODY_ELSE =
  "Everybody else notices nothing. Otto's own pages, free tools and sign-in stay open.";

export function blocked(
  target: Target,
  step: Step,
  seen: { count: number; of: number; period: string },
  rule: string,
  now: number,
): Words {
  const scraper = target.kind === "scraper";
  const who = scraper ? "a scraper program" : "one address";
  const made = scraper
    ? `${number(seen.count)} of the ${number(seen.of)} requests in ${seen.period} came from ${called(target)}. A scraper program copies our pages by itself, often from thousands of addresses at once.`
    : `${number(seen.count)} requests in ${seen.period} came from ${called(target)}. An address is one internet connection: a home, an office or a server.`;
  const others = scraper
    ? `Real visitors with the same kind of browser${isPeoples(target) ? "" : " on Linux"}`
    : "Everybody on the same internet connection";
  const end = clock(now + DAY);
  if (step === "refuse")
    return {
      subject: `Otto: ${who} is now refused for 24 hours`,
      lines: [
        `What happened: it got the "are you human" check, passed it and went on. ${made}`,
        `What I did: I refuse it until ${end}. Then I look again.`,
        `${others} can't open Otto until then. If a real person writes to you about it, undo it.`,
        EVERYBODY_ELSE,
        undo(rule),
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
      `You don't have to do anything. ${undo(rule)}`,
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

export const checkForEverybody = (passed: number, until: number): Words => ({
  subject: 'Otto: every visitor gets an "are you human" check for 1 hour',
  lines: [
    `What happened: ${number(passed)} requests in the last hour, from many different visitors. No single program or address stands out.`,
    `What I did: until ${clock(until)} every visitor passes a short check first. People pass it in a few seconds, and Google and Bing are let through.`,
    "In that hour AI apps, the Chrome extension and the payment service's messages can be refused. The payment service sends its messages again later.",
    `The check ends by itself. To end it now: open ${FIREWALL_URL} , press the three dots at the top right, then "Disable Attack Mode".`,
  ],
});

export const checkStops = (): Words => ({
  subject: "Otto: please look, the flood goes on after 4 hours",
  lines: [
    'Every visitor had to pass the "are you human" check for 4 hours, and the flood is still there. I don\'t make it longer by myself.',
    `If the site is slow, switch it on for longer: open ${FIREWALL_URL} , three dots at the top right, "Enable Attack Mode", 24 hours.`,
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
    `I wanted to stop ${called(target)}, but every "[guard]" rule in Vercel's firewall is in use or missing.`,
    'Make one more, as in docs/guard.md step 3, for example "[guard] scraper 7".',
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
    "I wrote a whole rule into one of my own firewall rules and read it back. The rule stayed switched off, so no visitor noticed.",
    'From now on a scraper gets an "are you human" check first, and is refused only if it passes the check and goes on.',
  ],
});
