import { createHash } from "node:crypto";
import { ruleLines } from "@/features/eligibility/lib/check";
import { detectLanguage } from "@/i18n/detect";
import { postFacts } from "@/features/eligibility/lib/facts";
import { decodeEntities } from "@/features/jobs/lib/posting/html";
import { capText } from "@/features/jobs/lib/posting/posting";
import { foldCase } from "@/features/tailor/lib/tokens";
import { hash32, type PostLang } from "../store/codes";
import { jobPlaces } from "../facts/job-places";
import type { RawJob } from "./parsers";
import { joinLocation } from "./parsers/shared";
import { kindOf } from "@/features/board/lib/kind-of";
import { kindCode, type WorkKind } from "@/features/board/lib/kinds";
import { readJob, readTitle } from "../job-titles";
import { familyCode, packOccupation } from "../store/codes";
import { keptOpening } from "../match/paywall";
import { searchWords } from "../match/search-words";
import { encodePay, jobPay } from "../facts/pay";
import { withVisaWords } from "../facts/visa";
import { jobSeniority, saysNoExperience, yearsAsked } from "../match/level";
import { jobType, type StatedType } from "../facts/job-type";
import { namesSay, workplaceLabel, workplaceOf } from "../facts/workplace";
import { findSkills } from "../match/skills";
import { titleVectorKey } from "../match/title-vectors";
import type { Seniority } from "../types";

export const JOB_LIMITS = {
  feedDescriptionChars: 6_000,
  rulesChars: 1_500,
  keywords: 40,
  titleChars: 200,
  companyChars: 200,
  locationChars: 300,
  urlChars: 2_048,
} as const;

// What a listing keeps of a post: the text itself is read once here and dropped but for its first lines (and feeds').
export type NormalizedJob = {
  externalId: string;
  company: string;
  title: string;
  titleKey: string;
  location: string;
  // The places it can be taken from (job-places.ts), space-separated.
  places: string;
  remote: boolean;
  employmentType: StatedType | null;
  // Null: neither the title, the board nor the post says one.
  seniority: Seniority | null;
  // The kind of role its title names, or the kind of work its source states (settle.ts keeps it).
  family: WorkKind | null;
  occupation: string | null;
  minYears: number | null;
  // The language the post is written in, when the detector is sure (docs/i18n.md, job-post language).
  lang: PostLang | null;
  postedAt: number;
  validThrough: number | null;
  url: string;
  description: string;
  // The work-rights facts (eligibility/facts.ts).
  facts: string;
  // The pay range (pay.ts encodePay): the source's salary fields, else the post's text; "" for none.
  pay: string;
  // The post's first lines (paywall.ts keptOpening), "" for none.
  opening: string;
  keywords: string[];
  dedupeKey: number;
  groupKey: number;
  evergreen: boolean;
  contentHash: number;
};

function oneLine(value: string, max: number): string {
  const line = value.replace(/\s+/g, " ").trim();
  return line.length <= max ? line : `${line.slice(0, max - 1).trimEnd()}…`;
}

// listings.search: each word once, sorted, each after a space, so `like '% word%'` finds a word's start.
export function searchText(parts: readonly string[]): string {
  const words = new Set(searchWords(parts.join(" ")).split(" "));
  words.delete("");
  return ` ${[...words].sort().join(" ")} `;
}

const COMPANY_SUFFIX =
  /\b(?:inc|llc|ltd|limited|gmbh|ag|sa|sas|bv|plc|corp|corporation|co|company|labs?|technologies|hq)\b/g;
const REMOTE_PLACE =
  /\b(?:remote|anywhere|worldwide|global|fully|hybrid|on ?site|work from home)\b/g;

export function brandName(company: string): string {
  return searchWords(company).replace(COMPANY_SUFFIX, " ").replace(/\s+/g, " ").trim();
}

function shortKey(key: string): string {
  return createHash("md5").update(key).digest("hex").slice(0, 16);
}

// 53 bits of the old 16-hex-digit key, so the migration could convert stored keys.
const dedupeNumber = (key: string) => Number(BigInt(`0x${key}`) >> 11n);
// The first 32 bits, read signed as Postgres does.
const groupNumber = (key: string) => Number.parseInt(key.slice(0, 8), 16) | 0;

export function dedupeKey(company: string, title: string, location: string): number {
  const name = brandName(company);
  const role = searchWords(title)
    .replace(/\b(?:sr)\b/g, "senior")
    .replace(/\s+/g, " ");
  const place = [...new Set(searchWords(location).replace(REMOTE_PLACE, " ").split(" "))]
    .filter(Boolean)
    .sort()
    .join(" ");
  return dedupeNumber(shortKey(`${name}|${role}|${place}`));
}

// Bump when normalizing writes something new: every job row is then rewritten (docs/handoff.md §5, database space).
// 6: the pay range (2026-12-18). 7: levels checked against the title, remote read from the title, OTE pay marked,
// cities that are only region names dropped (2026-12-19). 8: remote, hybrid, on-site, level, type, pay and visa read from
// the whole post (2026-12-22).
const NORMALIZE_VERSION = "8";
const VERSION_BEFORE = "7";

const keyHash = (version: string, job: RawJob) =>
  hash32([version, job.company, job.hashKey].join("\u0000"));

// 32 bits of sha256: a change missed by a collision is 1 in 4 billion.
export const contentHash = (job: RawJob): number =>
  job.hashKey === undefined
    ? hash32(fieldParts(job).join("\u0000"))
    : keyHash(NORMALIZE_VERSION, job);

// The hash the version before gave a job whose list has no post (Workday).
export const olderHash = (job: RawJob): number => keyHash(VERSION_BEFORE, job);

function fieldParts(job: RawJob): string[] {
  return [
    NORMALIZE_VERSION,
    job.company,
    job.title,
    job.location,
    String(job.remote),
    job.employmentType ?? "",
    String(job.postedAt ?? ""),
    String(job.validThrough ?? ""),
    job.url,
    job.seniority ?? "",
    job.text,
    job.pay === undefined ? "" : job.pay === null ? "-" : encodePay(job.pay),
    ...(job.work ? [job.work.kind] : []),
  ];
}

// The title's reading, unless it names no kind of work, or another one than the occupation code its source gives.
function kindOfJob(
  title: string,
  work: RawJob["work"],
  read: ReturnType<typeof readJob>,
): Pick<NormalizedJob, "family" | "occupation"> {
  if (!work) return read;
  const named = kindOf(packOccupation(read.occupation), familyCode(read.family));
  if (named === kindCode(work.kind)) return read;
  // "Konsult": only the post's skills spoke.
  const says = named !== 0 && !readTitle(title).unsaid;
  return says && !work.coded ? read : { family: work.kind, occupation: null };
}

const FILLER_TITLE =
  /\b(?:general (?:application|applications|interest|submission)|talent (?:community|pool|network|pipeline)|future (?:opportunit(?:y|ies)|openings?|roles?|positions?|hires?)|open application|expression of interest|speculative application|spontaneous application|unsolicited application|(?:submit|send us) your (?:resume|cv)|don'?t see (?:a|the|your)(?: right| perfect)? (?:role|job|position|fit|opening)|(?:can'?t|cannot) find (?:a|the|your)(?: right)? (?:role|job|position))\b/;

export function isFillerTitle(title: string): boolean {
  return FILLER_TITLE.test(foldCase(title).replace(/[’‘]/g, "'"));
}

const PLACE_WORDS = new Set(
  (
    "remote anywhere worldwide global hybrid onsite on site office fully home wfh based " +
    "emea apac apj amer americas latam noram nordics dach benelux europe european eu uk us usa " +
    "north south east west central america united states kingdom canada mexico brazil argentina " +
    "colombia chile peru germany france spain portugal italy netherlands belgium ireland poland " +
    "sweden norway denmark finland switzerland austria czechia romania greece israel turkey " +
    "australia zealand japan korea singapore philippines indonesia vietnam thailand malaysia " +
    "nigeria kenya egypt africa asia pacific middle region timezone time zone zones"
  ).split(" "),
);
const PLACE_LINE =
  /\b(?:locations?|based in|located in|relocat\w*|on-?site|in-?office|hybrid|remote|time ?zones?|commut\w*)\b/;
const PAY_LINE =
  /[$£€¥]\s?\d|\b\d{2,3}[,.]\d{3}\b|\b\d{2,3}k\b|\b(?:salary|compensation|pay range|base pay|ote|equity|per hour|hourly)\b/;

function placeTokens(location: string): Set<string> {
  return new Set(
    searchWords(location)
      .split(" ")
      .filter((word) => word.length >= 2),
  );
}

function withoutPlace(words: string, place: ReadonlySet<string>, { numbers = false } = {}): string {
  return words
    .split(" ")
    .filter(
      (word) =>
        word && !place.has(word) && !PLACE_WORDS.has(word) && !(numbers && /^\d+$/.test(word)),
    )
    .join(" ");
}

export function groupKey(company: string, title: string, location: string, text: string): number {
  const place = placeTokens(location);
  const name = searchWords(company).replace(COMPANY_SUFFIX, " ").replace(/\s+/g, " ").trim();
  const role = withoutPlace(searchWords(title).replace(/\b(?:sr)\b/g, "senior"), place);
  const lines = text.split("\n");
  const kept = lines.filter((line) => {
    const folded = foldCase(line);
    return !PLACE_LINE.test(folded) && !PAY_LINE.test(folded);
  });
  const source = kept.join("").length >= text.length * 0.3 ? kept : lines;
  const body = source
    .map((line) => withoutPlace(searchWords(line), place, { numbers: true }))
    .filter(Boolean)
    .join("\n");
  const hash = createHash("sha256").update(body).digest("base64url").slice(0, 16);
  return groupNumber(shortKey(`${name}|${role}|${hash}`));
}

const lineKey = (line: string) => line.replace(/\s+/g, " ").trim().toLowerCase();
const MIN_BOILERPLATE_CHARS = 40;

export function boilerplateLines(texts: readonly string[]): Set<string> {
  const shared = new Set<string>();
  if (texts.length < 4) return shared;
  const seen = new Map<string, number>();
  for (const text of texts) {
    for (const key of new Set(text.split("\n").map(lineKey))) {
      if (key.length >= MIN_BOILERPLATE_CHARS) seen.set(key, (seen.get(key) ?? 0) + 1);
    }
  }
  const threshold = Math.max(3, texts.length / 2);
  for (const [key, times] of seen) if (times >= threshold) shared.add(key);
  return shared;
}

const LANGUAGE_SAMPLE_CHARS = 4_000;

// Read from the post's own words, so a careers page's shared English footer doesn't decide.
export function postLanguage(title: string, text: string): PostLang | null {
  const sample = `${title}\n${text.slice(0, LANGUAGE_SAMPLE_CHARS)}`;
  const { lang } = detectLanguage(sample);
  if (lang !== "unknown") return lang;
  // Mostly another alphabet (Russian, Japanese): not known would read as English.
  const letters = sample.match(/\p{L}/gu)?.length ?? 0;
  const latin = sample.match(/\p{Script=Latin}/gu)?.length ?? 0;
  return letters > latin * 2 ? "other" : null;
}

export function normalizeJob(
  job: RawJob,
  now: number,
  boilerplate: ReadonlySet<string> = new Set(),
  textChars = 0,
): NormalizedJob {
  const title = oneLine(job.title, JOB_LIMITS.titleChars);
  // Some boards send their name HTML-escaped ("hims &#038; hers").
  const company = oneLine(decodeEntities(job.company), JOB_LIMITS.companyChars);
  const location = oneLine(job.location, JOB_LIMITS.locationChars);
  const text = job.text.trim();
  const own =
    boilerplate.size === 0
      ? text
      : text
          .split("\n")
          .filter((line) => !boilerplate.has(lineKey(line)))
          .join("\n");
  const brand = brandName(company);
  const keywords = findSkills(`${title}\n${own}`, JOB_LIMITS.keywords + 1)
    .filter((skill) => searchWords(skill) !== brand)
    .slice(0, JOB_LIMITS.keywords);
  const kind = kindOfJob(title, job.work, readJob(title, keywords));
  const type = jobType(title, job.employmentType, own);
  const years = yearsAsked(own);
  const postedAt = job.postedAt !== null && job.postedAt <= now ? job.postedAt : now;
  const rules = ruleLines(text, JOB_LIMITS.rulesChars);
  const places = jobPlaces(location, rules).join(" ");
  const { remote } = job;
  const workplace = workplaceOf({ title, location, remote, text, occupation: kind.occupation });
  // Remote has its own mark; hybrid and on-site are kept in the place (packs.ts hotFacts), where only the post says so.
  const said = workplace === "remote" || workplace === namesSay({ title, location });
  return {
    externalId: job.externalId.slice(0, 300),
    company,
    title,
    titleKey: titleVectorKey(title),
    location: said
      ? location
      : joinLocation([workplaceLabel(workplace), location.replace(/^(?:Onsite|Remote) · /, "")]),
    places,
    remote: workplace === "remote",
    employmentType: type,
    seniority: jobSeniority(title, {
      board: job.seniority,
      internship: job.employmentType === "internship",
      years,
      open: years === null && saysNoExperience(own),
    }),
    family: kind.family,
    occupation: kind.occupation,
    minYears: years?.least || null,
    lang: postLanguage(title, own),
    postedAt,
    validThrough: job.validThrough,
    url: job.url.slice(0, JOB_LIMITS.urlChars),
    description: textChars > 0 ? capText(text, textChars) : "",
    facts: withVisaWords(postFacts({ location, text: rules }), {
      title,
      occupation: kind.occupation,
      text,
    }),
    pay: encodePay(jobPay(job.pay, text, places, { company, location })),
    opening: keptOpening(text, job.excerpt),
    keywords,
    dedupeKey: dedupeKey(company, title, location),
    groupKey: groupKey(company, title, location, text),
    evergreen: isFillerTitle(title),
    contentHash: contentHash(job),
  };
}
