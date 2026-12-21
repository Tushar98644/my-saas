// Years and degrees a post asks for, and the degree a resume shows. Each reader says nothing when unsure.

const NUMBER_WORDS: Readonly<Record<string, number>> = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  eleven: 11,
  twelve: 12,
  fifteen: 15,
  twenty: 20,
};

const NUMBER = `(\\d{1,2}|${Object.keys(NUMBER_WORDS).join("|")})`;
// "5+ years", "5-7 years", "at least two years", "two (2) years", "3 or more years".
const YEARS_SOURCE = `\\b${NUMBER}\\s*(?:\\+|plus)?\\s*(?:\\(\\s*\\d{1,2}\\s*\\+?\\s*\\)\\s*)?(?:(?:-|–|—|to)\\s*${NUMBER}\\s*\\+?\\s*)?(?:or more\\s+)?(?:years?|yrs?)\\b`;

// For post.ts: does a clause name a number of years at all.
export const YEARS_WORDS = new RegExp(YEARS_SOURCE, "i");
const YEARS_ASK = new RegExp(
  `(?:\\b(?:at least|minimum(?: of)?|min\\.?)\\s+)?${YEARS_SOURCE}`,
  "gi",
);
// Years that aren't an experience ask: ages, history, the company's own record.
const NOT_AN_ASK =
  /^\s*(?:old|ago|of age|of (?:our|the company)|in business|warranty)\b|^\s*(?:of\s+)?(?:\w+\s+){0,3}(?:history|anniversary)\b/i;
const OURS = /\b(?:we|we['’]ve|our|the company|founded)\b/i;
const MAX_YEARS = 20;

export type YearsAsk = { min: number; max: number | null; text: string };

function numberOf(word: string | undefined): number | null {
  if (!word) return null;
  const value = /^\d+$/.test(word) ? Number(word) : NUMBER_WORDS[word.toLowerCase()];
  return value !== undefined && value >= 1 && value <= MAX_YEARS ? value : null;
}

// The years one clause asks for: the lower bound of a range, the number after "at least".
export function parseYearsAsk(clause: string): YearsAsk | null {
  if (OURS.test(clause)) return null;
  for (const match of clause.matchAll(YEARS_ASK)) {
    const after = clause.slice(match.index + match[0].length);
    if (NOT_AN_ASK.test(after)) continue;
    const min = numberOf(match[1]);
    if (min === null) continue;
    const max = numberOf(match[2]);
    return { min, max: max !== null && max > min ? max : null, text: match[0].trim() };
  }
  return null;
}

// The most years any of the post's asks names: the ask for overall experience is usually the largest.
export function yearsAsked(clauses: readonly string[]): YearsAsk | null {
  let best: YearsAsk | null = null;
  for (const clause of clauses) {
    const ask = parseYearsAsk(clause);
    if (ask && (!best || ask.min > best.min)) best = ask;
  }
  return best;
}

export type DegreeLevel = "any" | "associate" | "bachelor" | "master" | "doctorate";

export const DEGREE_RANK: Record<DegreeLevel, number> = {
  any: 1,
  associate: 1,
  bachelor: 2,
  master: 3,
  doctorate: 4,
};

// Long forms read anywhere; short forms ("BS", "MA") only next to "/", "or", "in" or "degree", so "MS Office" isn't one.
const LEVEL_WORDS: readonly (readonly [Exclude<DegreeLevel, "any">, RegExp])[] = [
  [
    "doctorate",
    /\b(?:ph\.?\s?d|doctorate|doctoral degree|d\.?phil|doctorado|doutorado|doctorat|promotion \(dr\.?\))\b/i,
  ],
  [
    "master",
    /\b(?:master(?:['’]s|s)|master (?:degree|of)|mba|m\.?sc|m\.?eng|m\.?tech|m\.?phil|ll\.?m|máster|maestr[ií]a|mestrado)\b/i,
  ],
  [
    "bachelor",
    /\b(?:bachelor(?:['’]?s)?|b\.?sc|b\.?eng|b\.?tech|bba|b\.?com|ll\.?b|bsn|bfa|undergraduate degree|licenciatura|bacharelado|four[- ]year degree|4[- ]year degree)\b/i,
  ],
  ["associate", /\bassociate(?:['’]?s)? (?:degree|of)\b/i],
];
const SHORT_FORMS: readonly (readonly [Exclude<DegreeLevel, "any">, RegExp])[] = [
  ["doctorate", /\bPh\.?D\b/],
  ["master", /\b(?:M\.S\.|MS|M\.A\.|MA)(?=\s*(?:\/|,? or\b|in\b|degree\b|\())/],
  ["bachelor", /\b(?:B\.S\.|BS|B\.A\.|BA)(?=\s*(?:\/|,? or\b|in\b|degree\b|\())/],
  ["master", /(?:\/|\bor )\s*(?:M\.S\.|MS|M\.A\.|MA)\b/],
  ["bachelor", /(?:\/|\bor )\s*(?:B\.S\.|BS|B\.A\.|BA)\b/],
];
// "Degree" alone: not "360-degree", "a high degree of", "degree of autonomy".
const ANY_DEGREE = /(?<!\d[\s-]?)(?<!\bhigh )\b(?:degree|university diploma|diplom)\b(?!\s+of\b)/i;
const SCHOOL_ONLY = /\bhigh[- ]school\b|\bGED\b|\bsecondary school\b/i;
const EQUIVALENT =
  /\bor (?:the )?equivalent\b|\bequivalent (?:practical |work |professional |relevant )?experience\b|\bor (?:relevant|related|comparable) (?:work )?experience\b/i;
const NICE =
  /\b(?:preferred|preferably|a plus|nice[- ]to[- ]have|bonus|ideally|desirable|advantage)\b/i;

function levelsIn(text: string, shortForms: boolean): DegreeLevel[] {
  const found = new Set<DegreeLevel>();
  for (const [level, pattern] of LEVEL_WORDS) if (pattern.test(text)) found.add(level);
  if (shortForms)
    for (const [level, pattern] of SHORT_FORMS) if (pattern.test(text)) found.add(level);
  if (found.size === 0 && ANY_DEGREE.test(text)) found.add("any");
  return [...found];
}

const byRank = (a: DegreeLevel, b: DegreeLevel) => DEGREE_RANK[a] - DEGREE_RANK[b];

// For post.ts: does a clause name a degree at all.
export function namesDegree(clause: string): boolean {
  return levelsIn(clause, true).length > 0;
}

export type DegreeAsk = { level: DegreeLevel; equivalent: boolean; text: string };

// The lowest degree a clause asks for ("Bachelor's or Master's" asks for a bachelor's).
export function parseDegreeAsk(clause: string): DegreeAsk | null {
  if (NICE.test(clause)) return null;
  const levels = levelsIn(clause, true).sort(byRank);
  const level = levels[0];
  if (!level) return null;
  if (level === "any" && SCHOOL_ONLY.test(clause)) return null;
  return { level, equivalent: EQUIVALENT.test(clause), text: clause.trim() };
}

export function degreeAsked(clauses: readonly string[]): DegreeAsk | null {
  let best: DegreeAsk | null = null;
  for (const clause of clauses) {
    const ask = parseDegreeAsk(clause);
    if (!ask) continue;
    // The lowest degree any required line names is what the post needs.
    if (!best || DEGREE_RANK[ask.level] < DEGREE_RANK[best.level]) best = ask;
    else if (DEGREE_RANK[ask.level] === DEGREE_RANK[best.level] && ask.equivalent) best = ask;
  }
  return best;
}

// A resume's degree field on its own ("B.S.", "MA") is read for short forms at its start.
const FIELD_SHORT: readonly (readonly [Exclude<DegreeLevel, "any">, RegExp])[] = [
  ["doctorate", /^(?:Ph\.?\s?D|D\.?Phil)\b/i],
  ["master", /^(?:M\.?S\.?c?|M\.?A|M\.?Eng|M\.?Ed|MFA|MPH|MPA)\b/],
  ["bachelor", /^(?:B\.?S\.?c?|B\.?A|B\.?E|B\.?Eng|B\.?Ed|BFA|BSN)\b/],
  ["associate", /^(?:A\.?A\.?S?|A\.?S)\b/],
];

function fieldLevels(field: string): DegreeLevel[] {
  const text = field.trim();
  if (!text) return [];
  const levels = levelsIn(text, true);
  for (const [level, pattern] of FIELD_SHORT) if (pattern.test(text)) levels.push(level);
  return levels.length > 0 ? levels : ["any"];
}

// The highest degree a resume shows: its degree fields, then long forms ("Bachelor of", "MBA") anywhere else.
export function resumeDegree(degreeFields: readonly string[], otherText = ""): DegreeLevel | null {
  const levels = [
    ...degreeFields.flatMap(fieldLevels),
    ...levelsIn(otherText, false).filter((level) => level !== "any"),
  ].sort(byRank);
  return levels.at(-1) ?? null;
}

export type DegreeFit = "met" | "missing" | "unclear";

export function degreeFit(ask: DegreeAsk, have: DegreeLevel | null): DegreeFit {
  if (have === null) return "missing";
  if (DEGREE_RANK[have] >= DEGREE_RANK[ask.level]) return "met";
  // A degree of unknown level against a named one can't be judged.
  return have === "any" ? "unclear" : "missing";
}
