import { fmt } from "@/i18n/format";
import englishWords from "@/data/texts/en/match-reasons.json";
import { offersSponsorship, refusesSponsorship } from "@/features/eligibility/lib/cues";
import type { WorkRegion } from "@/features/eligibility/lib/profile";
import { foldCase } from "@/features/tailor/lib/tokens";

// Never "will sponsor you": a licence or past petitions show the company can, not that it will.

export type VisaFacts = {
  ukSponsor: boolean;
  h1bYear: number | null;
};

const H1B_RECENT_YEARS = 4;

const LEGAL_SUFFIX =
  /\b(?:inc|incorporated|llc|l\.l\.c|ltd|limited|plc|corp|corporation|co|company|gmbh|ag|sa|sas|bv|b\.v|lp|llp|pbc|pty|uk)\b\.?/g;

export function companyKey(name: string): string {
  return foldCase(name)
    .replace(/&/g, " and ")
    .replace(/[^\p{L}\p{N}\s.]/gu, " ")
    .replace(LEGAL_SUFFIX, " ")
    .replace(/\./g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function fiscalYearOf(now: number): number {
  const date = new Date(now);
  // The US fiscal year starts on 1 October.
  return date.getUTCFullYear() + (date.getUTCMonth() >= 9 ? 1 : 0);
}

function recentH1b(facts: VisaFacts, now: number): boolean {
  return facts.h1bYear !== null && fiscalYearOf(now) - facts.h1bYear <= H1B_RECENT_YEARS;
}

export function visaLines(
  facts: VisaFacts | null,
  now: number,
  words: (typeof englishWords)["visa"] = englishWords.visa,
): string[] {
  if (!facts) return [];
  const lines: string[] = [];
  if (facts.ukSponsor) lines.push(words.ukSponsor);
  if (facts.h1bYear !== null && recentH1b(facts, now))
    lines.push(fmt(words.h1b, { year: facts.h1bYear }));
  return lines;
}

export function sponsorRegions(facts: VisaFacts | null, now: number): WorkRegion[] {
  if (!facts) return [];
  const regions: WorkRegion[] = [];
  if (facts.ukSponsor) regions.push("uk");
  if (recentH1b(facts, now)) regions.push("us");
  return regions;
}

// What the visas ask of the work itself: a degree in the job's own subject (US 8 CFR 214.2(h)(4)(ii); UK skill level RQF
// 6, since 22 July 2025). O*NET codes by their start.
const DEGREE_WORK =
  /^(?:11-(?:2021|3021|3031|9041|9111|9121)|13-(?:1111|20[1-4])|15-(?!123)|17-[12]|19-[1-3]|23-1|25-(?:1(?!194)|20[2-5])|27-3042|29-1(?!126|292)|41-9031)/;
// Titles read as such work that ask for less: "Accounts Receivable Representative", "Field Service Engineer".
const LESSER_TITLE =
  /\b(?:representative|rep|clerk|technician|(?<!research )coordinator|specialist|advis[oe]r|supervisor|abstractor|runner|receivable|payable|bookkeeper|marketing (?:executive|associate|assistant)|service engineer|field service|care manager|document control|manufacturing tech|mortgage|coding|credit controller|trainee|apprentice|co-?op|per[- ]diem|prn|banker|practice assistant|adjunct|provider network|(?:branch|financial cent(?:er|re)) manager)s?\b/i;
// The US asks no degree of a nurse; the UK's visa takes them.
const NURSE = /\b(?:RN|nurs(?:e|ing))\b/i;
const NURSE_WORK = /^(?:29-1141|11-9111)/;

// A job's visa mark, two bits of the scan (packs.ts): its post offers one or refuses, or the work can get one.
export const VISA_MARK = { none: 0, degree: 1, offers: 2, refuses: 3 } as const;

export function visaMark(job: {
  title: string;
  occupation: string | null;
  places: string;
  internship: boolean;
  facts: string;
}): number {
  const said = visaSaid(job.facts);
  if (said) return VISA_MARK[said];
  if (!job.occupation || job.internship || !DEGREE_WORK.test(job.occupation)) return 0;
  if (LESSER_TITLE.test(job.title)) return 0;
  if (NURSE_WORK.test(job.occupation) && NURSE.test(job.title) && !/\bGB\b/.test(job.places))
    return 0;
  return VISA_MARK.degree;
}

const REGISTER_OF: Record<string, WorkRegion> = { GB: "uk", US: "us" };

// Whether a job may be listed under "Visa sponsor": its post offers one, or the work can get one and its employer is on
// the register of the job's own country.
export function sponsorsJob(
  facts: VisaFacts | null,
  mark: number,
  country: string | null,
  now: number,
): boolean {
  if (mark !== VISA_MARK.degree) return mark === VISA_MARK.offers;
  const region = country ? REGISTER_OF[country] : undefined;
  return region !== undefined && sponsorRegions(facts, now).includes(region);
}

// Work behind a security clearance or export rules is for citizens and residents, though the post may not say so in the
// words eligibility reads.
const CLEARANCE_WORDS = [
  "ts/sci",
  "top secret",
  "polygraph",
  "public trust",
  "security cleared",
  "security vetting",
  "u.s. person",
  " us persons",
  "citizens or lawful permanent",
  "citizens or permanent",
  "citizen or permanent",
];
const CLEARANCE =
  /\b(?:security|secret|sc|dv|dod|ts|nv1) clearance|\bclearance[^.\n]{0,20} secret\b|\bcleared\b[^\n]{0,60}\b(?:ts|sci|poly|secret)\b|\b(?:ts|fs|ci) poly\b|\bfull[- ]scope poly\b/;
// The first line is the title: "Systems Engineer (Cleared)", "Software Engineer - TS/SCI w/ Poly".
const CLEARED_TITLE = /^[^\n]*(?:\bcleared\b|\bpoly\b|\bclearance\b)/;
const US_CITIZEN = String.raw`(?:u\.?s\.?a?|united states|american) citizen(?:s|ship)?`;
// Refusals the eligibility check doesn't know: "not eligible for visa support", "without the need for company
// sponsorship", "Is sponsorship available? No", "US Citizen" on a line of its own.
const NO_VISA = new RegExp(
  [
    String.raw`\b(?:not|never|no|cannot|unable|without|neither)\b[^.\n]{0,90}\b(?:visa|immigration|work permit)[- ](?:support|sponsor\w*|assistance|transfer)`,
    String.raw`\bwithout\b[^.\n]{0,60}\bsponsorship\b`,
    String.raw`\b(?:not|without)\b[^.]{0,20}\bnow or in the\s+future\b[^.]{0,30}\b(?:require|sponsor)`,
    String.raw`\bsponsorship\b(?: (?:is|be))?(?: available| offered| provided)?\s*[?:]\s*(?:no|none|n/a)\b`,
    String.raw`\b(?:sponsorship|visas?|h-?1-?b)\b[^.\n]{0,90}\b(?:cannot|not) be (?:supported|considered|accepted|offered|provided)\b`,
    String.raw`\b(?:visa|immigration) (?:support|assistance)\b[^.\n]{0,40}\bnot (?:available|offered|provided|possible)\b`,
    String.raw`\bsponsorship\b[^.\n]{0,40}\b(?:offered|available|provided) (?:exclusively|only)\b`,
    String.raw`(?:^|\n)\W*(?:must be (?:an? )?)?${US_CITIZEN}(?: only| required)?\W*(?:\n|$)`,
    String.raw`\b(?:must|requires?|requiring|need to)\b[^.\n]{0,40}\b${US_CITIZEN}\b`,
    String.raw`\b${US_CITIZEN}\b[^.\n]{0,20}\b(?:mandatory|required|only)\b`,
  ].join("|"),
);

// Without their first letters, which may be capitals: one search each.
const VISA_HINTS = [
  "visa",
  "Visa",
  "VISA",
  "ponsor",
  "PONSOR",
  "ork permit",
  "ork Permit",
  "mmigration",
  "1B",
  "1b",
];
const SPEAKS_OF_VISAS = /visa|sponsor|work permit|immigration|h-?1b|citizen/;
const VISA_WORDS =
  /\bvisas?\b|\bimmigration\b|\bwork permits?\b|\bh-?1-?b\b|\bblue card\b|\bgreen card\b|\bskilled worker\b|\blmia\b/i;
const SPONSORSHIP = /(?<!financial )\bsponsorship (?:is )?(?:available|offered|provided)\b/i;
// "Visa sponsorship and relocation to London" in a list of benefits.
const LISTED_OFFER =
  /^\W*visa sponsorship (?:and|&|\+|for)\s|\b(?:relocation|package|assistance|benefits)\b[^.\n]{0,30}\bincluding visa sponsorship\b/i;
// "Visa support" the post denies or leaves to clients, students or a law team is no offer to the person hired.
const OFFER_DENIED =
  /\bwithout\b[^.\n]{0,80}\b(?:visa|sponsor)|(?:\bnot|n['’]t)\s+(?:currently\s+)?(?:require|need)\b[^.\n]{0,40}\b(?:visa|sponsor|immigration)|\bnot\s+(?:currently\s+)?(?:offered|available|provided|apply|able)\b|\bavailable\s*[:\-–]\s*no\b|\b(?:visa|immigration)\b[^.\n]{0,20}\b(?:to|for)\b[^.\n]{0,20}\b(?:clients|customers|patients|students|guests)\b|\b(?:clients?|customers?|patients?|students?|employees['’]?|cases?|law|attorneys?|petitions?|applications?)\b[^.\n]{0,40}\b(?:visas?|immigration)\b/i;

const offersVisa = (line: string): boolean =>
  (LISTED_OFFER.test(line) ||
    ((VISA_WORDS.test(line) || SPONSORSHIP.test(line)) && offersSponsorship(line))) &&
  !OFFER_DENIED.test(line);

// What a whole post says of a visa, as a last mark on its work-rights facts (eligibility/facts.ts), which go by its
// rules alone: "C" for a clearance or a refusal (read only for work that could get a visa), "S" for an offer.
export function withVisaWords(
  facts: string,
  { title, occupation, text }: { title: string; occupation: string | null; text: string },
): string {
  const degree = occupation !== null && DEGREE_WORK.test(occupation);
  const spoken = VISA_HINTS.some((word) => text.includes(word));
  if ((!degree && !spoken) || visaSaid(facts) === "refuses") return facts;
  const post = `${title}\n${text}`.toLowerCase();
  const all = spoken || post.includes("citizen") ? post.split("\n") : [];
  const on = all.map((line) => SPEAKS_OF_VISAS.test(line));
  const said = all.filter((_, i) => on[i]).flatMap((line) => line.split(/(?<=[.!?;•])\s+/));
  const offered = said.some(offersVisa);
  if (!degree && !offered) return facts;
  const closed =
    CLEARANCE_WORDS.some((word) => post.includes(word)) ||
    ((post.includes("clearance") || post.includes("cleared") || post.includes("poly")) &&
      (CLEARANCE.test(post) || CLEARED_TITLE.test(post))) ||
    said.some(refusesSponsorship) ||
    // A refusal may run over two lines ("Is sponsorship available?\nNo").
    NO_VISA.test(all.filter((_, i) => on[i] || on[i - 1] || on[i + 1]).join("\n"));
  const mark = closed ? "C" : offered ? "S" : "";
  return mark && facts ? `${facts};${mark}` : facts || mark;
}

// What those facts say of a visa: the last mark, or a rights line "n" for no sponsorship or "c" for citizens only.
function visaSaid(facts: string): "offers" | "refuses" | null {
  if (/(?:^|;)(?:C$|U(?:c|a?n))/.test(facts)) return "refuses";
  return /(?:^|;)S$/.test(facts) ? "offers" : null;
}
