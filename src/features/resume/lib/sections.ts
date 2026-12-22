import { MONTH_NAMES, PRESENT_WORDS, RANGE_WORDS, SHORT_MONTH_WORDS } from "./date-words";
import type { ExtraKind, SectionKey } from "./schema";
import { HEADING_LANGUAGES } from "./sections-lang";

export type HeadingKind = SectionKey | "other";

const MAX_HEADING_CHARS = 60;
const MAX_HEADING_WORDS = 6;

const PHRASE_INDEX = new Map<string, HeadingKind>();
const SQUASHED_INDEX = new Map<string, HeadingKind>();
const WEAK_HEADINGS = new Set<string>();
const EXTRA_INDEX = new Map<string, ExtraKind>();
const EXTRA_HEAD_WORDS = new Map<string, ExtraKind | null>();
const DROPPED_HEADINGS = new Set<string>();

const addNew = <T>(index: Map<string, T>, key: string, value: T) => {
  if (!index.has(key)) index.set(key, value);
};
const list = (joined: string) => joined.split(", ");
const entries = <T extends string>(groups: Partial<Record<T, string>>) =>
  (Object.entries(groups) as [T, string][]).flatMap(([kind, joined]) =>
    list(joined).map((text) => ({ kind, words: normalizeWords(text) })),
  );

// English comes first in headings.json, so it wins a tie.
const LANGUAGES = HEADING_LANGUAGES.map((language) => {
  for (const { kind, words } of entries(language.phrases)) {
    addNew(PHRASE_INDEX, words.join(" "), kind);
    addNew(SQUASHED_INDEX, words.join(""), kind);
  }
  for (const word of normalizeWords(language.weak)) WEAK_HEADINGS.add(word);
  for (const { kind, words } of entries(language.extras))
    addNew(EXTRA_INDEX, words.join(" "), kind);
  for (const { kind, words } of entries(language.extraHeads))
    addNew(EXTRA_HEAD_WORDS, words.join(""), kind === "null" ? null : kind);
  for (const phrase of list(language.dropped))
    DROPPED_HEADINGS.add(normalizeWords(phrase).join(" "));
  return {
    heads: new Map(entries(language.heads).map(({ kind, words }) => [words.join(""), kind])),
    modifiers: new Set(normalizeWords(language.modifiers)),
    volunteer: new Set(
      list(language.extraHeads.volunteering ?? "").map((word) => normalizeWords(word).join("")),
    ),
  };
});
const [ENGLISH, ...FOREIGN] = LANGUAGES as [(typeof LANGUAGES)[number], ...typeof LANGUAGES];

function headKind(
  words: readonly string[],
  { heads, modifiers }: (typeof LANGUAGES)[number],
): HeadingKind | null {
  let kind: HeadingKind | null = null;
  for (const word of words) {
    const head = heads.get(word);
    if (head) kind ??= head;
    else if (!modifiers.has(word)) return null;
  }
  return kind;
}

export function classifyHeading(line: string): HeadingKind | null {
  if (line.length > 2 * MAX_HEADING_CHARS) return null;
  const segments = line.split("\t").filter((segment) => segment.trim());
  if (segments.length !== 1) return null;
  const raw = unwrapDecoration((segments[0] ?? "").trim());
  if (!raw || raw.length > MAX_HEADING_CHARS || /@|https?:|www\./i.test(raw)) return null;
  if (bulletText(raw) !== null) return null;

  const letters = raw.replace(/[^\p{L}]/gu, "");
  const isCapitals =
    letters.length > 1 && letters === letters.toUpperCase() && letters !== letters.toLowerCase();
  const strong = isCapitals || /:\s*$/.test(raw);

  const words = normalizeWords(raw);
  if (words.length === 0) return null;
  const singles = words.filter((word) => word.length === 1).length;
  if (words.length >= 3 && singles / words.length >= 0.7) {
    return SQUASHED_INDEX.get(words.join("")) ?? null;
  }
  if (words.length > MAX_HEADING_WORDS) return null;

  const phrase = words.join(" ");
  if (words.length === 1 && WEAK_HEADINGS.has(phrase) && !strong) return null;
  const exact = PHRASE_INDEX.get(phrase);
  if (exact) return exact;

  for (const language of LANGUAGES) {
    const kind = headKind(words, language);
    if (kind) return kind;
  }
  return null;
}

export function extraKindOf(line: string): ExtraKind | null {
  const kind = classifyHeading(line);
  if (kind !== "other" && kind !== "experience") return null;
  const words = normalizeWords(unwrapDecoration(line.trim()));
  if (kind === "experience") {
    const head = words.find((word) => !ENGLISH.modifiers.has(word));
    if (head === "volunteer" || head === "volunteering") return "volunteering";
    return words.some((word) => FOREIGN.some(({ volunteer }) => volunteer.has(word)))
      ? "volunteering"
      : null;
  }
  const phrase = words.join(" ");
  const exact = EXTRA_INDEX.get(phrase);
  if (exact) return exact;
  if (DROPPED_HEADINGS.has(phrase)) return null;
  for (const word of words) {
    const kind = EXTRA_HEAD_WORDS.get(word);
    if (kind !== undefined) return kind;
  }
  return "custom";
}

const SMALL_WORDS = new Set("a an and as at by for in of on or the to with".split(" "));

export function headingTitle(line: string): string {
  const text = unwrapDecoration(line.trim())
    .replace(/\(\s*cont(?:inued|['’]d|\.)?\s*\)/giu, " ")
    .replace(/[\s:]+$/u, "")
    .replace(/\s+/g, " ")
    .trim();
  if (/\p{Ll}/u.test(text)) return text;
  return text
    .toLowerCase()
    .split(" ")
    .map((word, index) =>
      index > 0 && SMALL_WORDS.has(word)
        ? word
        : word.replace(/\p{L}/u, (letter) => letter.toUpperCase()),
    )
    .join(" ");
}

export function headingsInLine(line: string): { kind: HeadingKind; text: string }[] {
  const whole = classifyHeading(line);
  if (whole) return [{ kind: whole, text: line.trim() }];
  if (!line.includes("\t")) return [];
  const found: { kind: HeadingKind; text: string }[] = [];
  for (const segment of line.split("\t")) {
    const kind = classifyHeading(segment);
    if (kind) found.push({ kind, text: segment.trim() });
  }
  return found;
}

export type SectionBlock = {
  kind: HeadingKind | null;
  heading: string;
  start: number;
  lines: string[];
};

export function splitIntoSections(lines: readonly string[]): SectionBlock[] {
  const preamble: SectionBlock = { kind: null, heading: "", start: 0, lines: [] };
  const blocks: SectionBlock[] = [preamble];
  let current = preamble;
  lines.forEach((line, index) => {
    const kind = classifyHeading(line);
    if (!kind) {
      current.lines.push(line);
    } else if (
      kind !== current.kind ||
      kind === "other" ||
      extraKindOf(line) !== extraKindOf(current.heading)
    ) {
      current = { kind, heading: line.trim(), start: index + 1, lines: [] };
      blocks.push(current);
    }
  });
  return blocks.filter((block) => block.kind !== null || block.lines.length > 0);
}

export function splitInlineHeading(
  line: string,
): { kind: HeadingKind; label: string; rest: string } | null {
  const match = /^([^:\t]{2,40}):\s*(.+)$/.exec(line.trim());
  const label = match?.[1]?.trim();
  const rest = match?.[2]?.trim();
  if (!label || !rest) return null;
  const kind = classifyHeading(`${label}:`);
  return kind ? { kind, label, rest } : null;
}

function unwrapDecoration(text: string): string {
  const wrapped = /^[-–—=~*•·|:#_]+\s*(.*?)\s*[-–—=~*•·|:#_]+$/u.exec(text);
  return wrapped ? `${wrapped[1]}${text.endsWith(":") ? ":" : ""}` : text;
}

// Accents fold away, so "FORMACION" and "Formación" read the same.
function normalizeWords(text: string): string[] {
  return text
    .replace(/\([^)]*\)|\[[^\]]*\]/g, " ")
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[&+/]/g, " and ")
    .replace(/['’]/g, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim()
    .split(" ")
    .filter(Boolean);
}

const BULLET_MARKER =
  /^(?:[•●○◦▪▫■□◆◇❖►▸▹▶➢➤➣➔→✓✔☑⦿⁃∙·‣\uf0b7\uf0a7\uf076\uf0d8\uf0fc\uf06e\uf06c\uf0a8\uf0d2\uf0e8]\s*|[-–—*]\s+|\(?\d{1,2}[.)]\s+|o\s+(?=\p{Lu}))/u;

export function bulletText(line: string): string | null {
  const trimmed = line.trim();
  const match = BULLET_MARKER.exec(trimmed);
  if (!match) return null;
  const rest = trimmed.slice(match[0].length).trim();
  return rest || null;
}

const MONTH = `(?:jan(?:uary)?|feb(?:ruary)?|mar(?:ch)?|apr(?:il)?|may|june?|july?|aug(?:ust)?|sep(?:t(?:ember)?)?|oct(?:ober)?|nov(?:ember)?|dec(?:ember)?|${MONTH_NAMES})\\.?`;
const YEAR = "(?:19|20)\\d{2}";
const SEASON = "(?:spring|summer|fall|autumn|winter)";
// Spanish and Portuguese put "de" before the year ("enero de 2020"); Brazilian CVs write "jan/2020".
const DATE =
  `(?:${MONTH}(?:,?\\s*|\\s*/\\s*|\\s+(?:de|del)\\s+)${YEAR}|(?:${SHORT_MONTH_WORDS})(?:\\.\\s*|\\s*/\\s*)${YEAR}|${MONTH}\\s*['’]\\d{2}|${SEASON},?\\s+${YEAR}` +
  `|(?:0?[1-9]|1[0-2])[/.-]${YEAR}|${YEAR}[/.-](?:0[1-9]|1[0-2])(?!\\d)|${YEAR})`;
const PRESENT = `(?:present|current|now|today|ongoing|date|${PRESENT_WORDS})`;
const RANGE_SEPARATOR = `\\s*(?:-|–|—|―|‒|−|~|to|until|till|through|thru)\\s*|\\s+(?:${RANGE_WORDS})\\s+`;
const EDGE_BEFORE = "(?<![\\p{L}\\p{N}])";
const EDGE_AFTER = "(?![\\p{L}\\p{N}])";

const DATE_RANGE = new RegExp(
  `${EDGE_BEFORE}(${DATE})(?:${RANGE_SEPARATOR})(${DATE}|${PRESENT})${EDGE_AFTER}`,
  "giu",
);
const SINGLE_DATE = new RegExp(`${EDGE_BEFORE}${DATE}${EDGE_AFTER}`, "giu");

export type DateRange = { text: string; start: string; end: string; index: number };

export function findDateRanges(line: string): DateRange[] {
  return [...line.matchAll(DATE_RANGE)].map((match) => ({
    text: match[0],
    start: (match[1] ?? "").trim(),
    end: (match[2] ?? "").trim(),
    index: match.index,
  }));
}

export function findDates(line: string): { text: string; index: number }[] {
  return [...line.matchAll(SINGLE_DATE)].map((match) => ({ text: match[0], index: match.index }));
}

export type DateStyle = "month-name" | "numeric" | "year" | "season";

const STARTS_WITH_SEASON = new RegExp(`^${SEASON}`, "i");
const PRESENT_ONLY = new RegExp(`^${PRESENT}$`, "iu");

export function dateStyle(date: string): DateStyle {
  if (STARTS_WITH_SEASON.test(date)) return "season";
  if (/^\p{L}/u.test(date)) return "month-name";
  return /^\d{4}$/.test(date.trim()) ? "year" : "numeric";
}

export function isPresent(date: string): boolean {
  return PRESENT_ONLY.test(date.trim());
}

// Bounded quantifiers (RFC 5321 lengths) so a 40k-character token can't backtrack for long.
const EMAIL =
  /[A-Z0-9._%+-]{1,64}@[A-Z0-9-]{1,63}(?:\.[A-Z0-9-]{1,63}){0,8}\.[A-Z]{2,24}(?![A-Z0-9-])/i;

export function findEmail(text: string): string | null {
  return text.includes("@") ? (EMAIL.exec(text)?.[0] ?? null) : null;
}

const PHONE_CANDIDATE = /(?<![\p{L}\p{N}+])\+?\(?\d[\d ().-]{5,22}\d(?![\p{L}\p{N}])/gu;
const YEAR_PAIR = /^(?:19|20)\d{2}\s*[-.]?\s*(?:19|20)\d{2}$/;
const DAY_MONTH_YEAR = /^\d{1,2}[./-]\d{1,2}[./-]\d{2,4}$|^(?:19|20)\d{2}[./-]\d{1,2}[./-]\d{1,2}$/;

export function findPhone(text: string): string | null {
  for (const match of text.matchAll(PHONE_CANDIDATE)) {
    const candidate = match[0].trim();
    const digits = candidate.replace(/\D/g, "");
    if (digits.length < 7 || digits.length > 15) continue;
    if (YEAR_PAIR.test(candidate) || DAY_MONTH_YEAR.test(candidate)) continue;
    if (/\s{2,}/.test(candidate)) continue;
    if (digits.length === candidate.length && digits.length < 10) continue;
    return candidate;
  }
  return null;
}

const URL_PATTERN =
  /(?:https?:\/\/|www\.)[^\s|,;<>"'()[\]{}]{1,500}|(?<![\p{L}\p{N}.@-])(?:[a-z0-9-]{1,63}\.){0,4}(?:linkedin\.com|github\.com|gitlab\.com|bitbucket\.org|behance\.net|dribbble\.com|medium\.com|stackoverflow\.com|kaggle\.com)\/[^\s|,;<>"'()[\]{}]{0,500}/giu;

const LINK_LABELS: Record<string, string> = {
  "linkedin.com": "LinkedIn",
  "github.com": "GitHub",
  "gitlab.com": "GitLab",
  "bitbucket.org": "Bitbucket",
  "behance.net": "Behance",
  "dribbble.com": "Dribbble",
  "medium.com": "Medium",
  "stackoverflow.com": "Stack Overflow",
  "kaggle.com": "Kaggle",
};

export type FoundLink = { label: string; url: string };

export function isLinkText(value: string): boolean {
  if (/\s/.test(value) || !value.includes("/")) return false;
  return !/\p{Lu}/u.test(value) || /\.[a-z]{2,}\//i.test(value);
}

export function findLinks(text: string): FoundLink[] {
  const seen = new Set<string>();
  const links: FoundLink[] = [];
  for (const match of text.matchAll(URL_PATTERN)) {
    const url = match[0].replace(/[.,;:!?]+$/, "");
    const key = url
      .toLowerCase()
      .replace(/^https?:\/\//, "")
      .replace(/^www\./, "")
      .replace(/\/$/, "");
    if (!key || seen.has(key)) continue;
    seen.add(key);
    const host = key.split("/")[0] ?? key;
    const site = Object.keys(LINK_LABELS).find(
      (domain) => host === domain || host.endsWith(`.${domain}`),
    );
    links.push({ label: (site && LINK_LABELS[site]) || host, url });
  }
  return links;
}
