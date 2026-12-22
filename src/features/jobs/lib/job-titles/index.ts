import {
  ANY_POINTS,
  ENGINEER_POINTS,
  familyFits,
  narrowestFamily,
  technicalFamily,
  titleRole,
} from "@/features/jobs/lib/match/roles";
import type { OccupationReader, TitleKind } from "@/features/jobs/lib/match/match";
import type { TitleRole } from "@/features/jobs/lib/match/roles";
import type { OccupationOption, RoleFamily } from "@/features/jobs/lib/types";
import rawData from "@/data/job-titles/occupations.json";
import type { OccupationData } from "./data-types";
import {
  CUSTOM_OCCUPATIONS,
  FUNCTIONS,
  LEAD_HEADS,
  TECH_NAMES,
  UNCLEAR_NAMES,
  WORK_HEADS,
} from "./tech";
import { cjkTitle } from "./cjk";
import { everydayOccupation } from "./everyday";
import { localKind } from "./local";
import { saysSoftware } from "./software";
import { GENERIC_WORDS, RANK_WORDS, titleKey, titleParts } from "./title";
import { englishTitle } from "./translate";

const data = rawData as OccupationData;

export type Occupation = {
  code: string;
  name: string;
  title: string;
  zone: number | null;
  major: string;
  minor: string;
};

export type OccupationHit = {
  code: string;
  via: "title" | "words" | "function";
  key: string;
};

type Index = {
  byCode: Map<string, Occupation>;
  keys: Map<string, string>;
  heads: Set<string>;
  longest: number;
  neighbours: Map<string, { close: string[]; related: string[] }>;
};

let built: Index | null = null;

function majorOf(code: string): string {
  return code.slice(0, 2);
}
function minorOf(code: string): string {
  return code.slice(0, 4);
}

function index(): Index {
  if (built) return built;
  const byCode = new Map<string, Occupation>();
  const keys = new Map<string, string>();
  const heads = new Set<string>();
  const close = new Map<string, string[]>();
  const related = new Map<string, string[]>();
  let longest = 1;
  const addKey = (key: string, code: string) => {
    if (!key || keys.has(key) || UNCLEAR_NAMES.has(key)) return;
    keys.set(key, code);
    const words = key.split(" ");
    longest = Math.max(longest, words.length);
    heads.add(words[words.length - 1]!);
  };
  data.codes.forEach((code, i) => {
    byCode.set(code, {
      code,
      name: data.names[i]!,
      title: data.titles[i]!,
      zone: data.zones[i] || null,
      major: majorOf(code),
      minor: minorOf(code),
    });
    close.set(
      code,
      data.close[i]!.map((other) => data.codes[other]!),
    );
    related.set(
      code,
      data.related[i]!.map((other) => data.codes[other]!),
    );
  });
  for (const custom of CUSTOM_OCCUPATIONS) {
    byCode.set(custom.code, {
      code: custom.code,
      name: custom.name,
      title: custom.name,
      zone: custom.zone,
      major: majorOf(custom.code),
      minor: minorOf(custom.code),
    });
    close.set(custom.code, [...custom.close]);
    related.set(custom.code, [...custom.related]);
  }
  const ours = new Set<string>();
  for (const [name, code] of TECH_NAMES) {
    const key = titleKey(name);
    if (!key.includes(" ") && GENERIC_WORDS.has(key)) continue;
    addKey(key, code);
    ours.add(key);
  }
  const shadowed = (key: string) => {
    const space = key.indexOf(" ");
    return space > 0 && RANK_WORDS.has(key.slice(0, space)) && ours.has(key.slice(space + 1));
  };
  data.aliases.forEach((list, i) => {
    for (const key of list.split("|")) if (!shadowed(key)) addKey(key, data.codes[i]!);
  });
  const closeSets = new Map<string, Set<string>>();
  const relatedSets = new Map<string, Set<string>>();
  const link = (sets: Map<string, Set<string>>, a: string, b: string) => {
    if (a !== b) sets.set(a, (sets.get(a) ?? new Set()).add(b));
  };
  for (const [code, list] of close) for (const other of list) link(closeSets, code, other);
  for (const [code, list] of related) for (const other of list) link(relatedSets, code, other);
  const bySoc = new Map<string, string[]>();
  for (const code of byCode.keys())
    bySoc.set(code.slice(0, 7), [...(bySoc.get(code.slice(0, 7)) ?? []), code]);
  for (const group of bySoc.values())
    for (const a of group) for (const b of group) link(closeSets, a, b);
  const neighbours = new Map<string, { close: string[]; related: string[] }>();
  for (const code of byCode.keys()) {
    const near = closeSets.get(code) ?? new Set<string>();
    neighbours.set(code, {
      close: [...near],
      related: [...(relatedSets.get(code) ?? [])].filter((other) => !near.has(other)),
    });
  }
  built = { byCode, keys, heads, longest, neighbours };
  return built;
}

export function occupationCodes(): string[] {
  return [...index().byCode.keys()];
}

export function occupationOf(code: string | null | undefined): Occupation | null {
  return code ? (index().byCode.get(code) ?? null) : null;
}

const SHORT_KEY = 3;

type Found = { code: string; start: number; end: number; length: number };

const TAILS = new Set([
  "worker",
  "member",
  "team",
  "staff",
  "crew",
  "associate",
  "colleague",
  "person",
]);

function beforeTail(words: readonly string[], end: number): boolean {
  const rest = words.slice(end + 1);
  return rest.length > 0 && rest.length <= 2 && rest.every((word) => TAILS.has(word));
}

function findInPart(words: readonly string[], first: boolean): Found | null {
  const { keys, heads, longest } = index();
  let head = -1;
  for (let i = words.length - 1; i >= 0; i--) {
    if (heads.has(words[i]!)) {
      head = i;
      break;
    }
  }
  let best: Found | null = null;
  const rank = (found: Found) => [found.end === head ? 1 : 0, found.length, found.end];
  const better = (found: Found, than: Found) => {
    const [a, b] = [rank(found), rank(than)];
    for (let i = 0; i < a.length; i++) if (a[i] !== b[i]) return a[i]! > b[i]!;
    return false;
  };
  for (let start = 0; start < words.length; start++) {
    for (let end = start; end < Math.min(words.length, start + longest); end++) {
      const key = words.slice(start, end + 1).join(" ");
      const code = keys.get(key);
      if (!code) continue;
      if (key.length <= SHORT_KEY && !first) continue;
      const found = { code, start, end, length: end - start + 1 };
      if (found.length === 1 && words.length > 1 && end !== head && !beforeTail(words, end))
        continue;
      if (!best || better(found, best)) best = found;
    }
  }
  return best;
}

export function classifyTitle(title: string): OccupationHit | null {
  const parts = titleParts(title);
  if (parts.length === 0) return null;
  const { keys } = index();
  const all = parts.flat().join(" ");
  const whole = keys.get(all);
  if (whole) return { code: whole, via: "title", key: all };
  const hit = (words: readonly string[], found: Found): OccupationHit => ({
    code: found.code,
    via: words.every((word, i) => (i >= found.start && i <= found.end) || RANK_WORDS.has(word))
      ? "title"
      : "words",
    key: words.slice(found.start, found.end + 1).join(" "),
  });
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]!;
    const next = parts[i + 1];
    // "Executive Assistant to the CMO": the boss named is not the job.
    const to = part.indexOf("to");
    if (to > 1) {
      const before = part.slice(0, to);
      const found = findInPart(before, i === 0);
      if (found && found.end === before.length - 1) return hit(before, found);
    }
    // "Executive Assistant, Marketing" names the job already: flipped, it would read as a marketing executive.
    const named = part.length > 1 ? keys.get(part.join(" ")) : undefined;
    if (named)
      return hit(part, { code: named, start: 0, end: part.length - 1, length: part.length });
    if (part.length <= 2 && next && next.length <= 4) {
      const flipped = [...next, ...part];
      const found = findInPart(flipped, i === 0);
      if (found && found.end === flipped.length - 1) return hit(flipped, found);
    }
    const of = part.indexOf("of");
    if (of > 0 && of <= 3 && of < part.length - 1) {
      const direct = findInPart(part, i === 0);
      if (direct && direct.length > 1) return hit(part, direct);
      const flipped = [...part.slice(of + 1), ...part.slice(0, of)];
      const found = findInPart(flipped, i === 0);
      if (found && found.end === flipped.length - 1) return hit(flipped, found);
    }
    const found = findInPart(part, i === 0);
    if (found) return hit(part, found);
  }
  return byFunction(parts);
}

function byFunction(parts: readonly (readonly string[])[]): OccupationHit | null {
  const words = parts.flat();
  const leads = words.some((word) => LEAD_HEADS.has(word));
  const works = words.some((word) => WORK_HEADS.has(word));
  if (!leads && !works) return null;
  const text = ` ${words.join(" ")} `;
  for (const [rule, leadCode, workCode] of FUNCTIONS) {
    const match = rule.exec(text);
    if (!match) continue;
    const code = leads ? leadCode : workCode;
    return code ? { code, via: "function", key: match[0].trim() } : null;
  }
  return null;
}

export function neighboursOf(code: string): {
  close: readonly string[];
  related: readonly string[];
} {
  return index().neighbours.get(code) ?? { close: [], related: [] };
}

// unsaid: the title doesn't say what an engineer works on, or names no job; the points its skills need to say software.
export type JobKind = TitleKind & { unsaid?: number };

const titleCache = new Map<string, JobKind>();
const TITLE_CACHE_MAX = 50_000;

// "Linguist & Copy Editor for UI, Product & Marketing Content": the role is before "for"; what follows is what it
// works on, not the kind of role.
const FOR_WHAT =
  /\s+for\s+(?:the\s+)?(?:[\w&/-]+[\s,]+){0,6}?(?:content|products?|projects?|teams?|clients?|accounts?|customers?|languages?|ui|apps?|games?)\b.*$/i;

export function readTitle(title: string): JobKind {
  const known = titleCache.get(title);
  if (known) return known;
  const kind = readTitleOnce(title.replace(FOR_WHAT, "") || title);
  if (titleCache.size >= TITLE_CACHE_MAX) titleCache.clear();
  titleCache.set(title, kind);
  return kind;
}

// The same for a job whose skills are known: they tell whether an "Engineer II" works on software or data.
export function readJob(title: string, skills: readonly string[]): TitleKind {
  const kind = readTitle(title);
  const family = kind.unsaid ? technicalFamily(skills, kind.unsaid) : null;
  if (!family) return kind;
  if (kind.occupation === ENGINEERING_MANAGER)
    return { family: "engineering", occupation: "11-3021.00" };
  return { family, occupation: family === "data" ? "15-1243.01" : "15-1252.00" };
}

// "Chef(fe) de garage", "Chef till enheten": the head of something, not a cook.
const BOSS =
  /\bchef(?:\s*[/.·*:(-]+\s*(?:chef)?fe\)?|fe)?\s+(?:d['’]\s*|(?:de|du|des|till|til|för|inom|på)\s)(?!\s*(?:partie|cuisine|rang|tournant|brigade|salle|(?:la )?restaura|garde|p[aâ]tiss|commis|bar))|\bchef(?=\s(?:unit[eé]|r[eé]gional|section|secteur|p[oô]le|bureau|projets?|mission)(?=\s|$))/gi;

// A system on a chip; in capitals it is a security operations centre.
const CHIP = /\bSoCs?\b/g;
// Shares and bonds, once "securities" and "security" read alike.
const SECURITIES = /\bsecurities\b/gi;
const ENGG = /\bengg\b/gi;
// "Cheffe ou chef d'équipe"
const BOTH_CHEFS = /\bchef(?:fe)? ou chef(?:fe)?\b/gi;
// "(ex Correspondent Operational Risk)", and the island of Java.
const NOT_THE_JOB =
  /\((?:ex|formerly|previously|ehem\.?|ehemals)[ -][^)]*\)|\b(?:west|central|east) java\b|\btalent (?:pool|community|network)\b(?! (?:manager|lead|partner|specialist))/gi;

function readTitleOnce(posted: string): JobKind {
  const named = (cjkTitle(posted) ?? posted)
    .replace(CHIP, "chip")
    .replace(SECURITIES, "financial investment")
    .replace(ENGG, "engineering")
    .replace(BOTH_CHEFS, "chef")
    .replace(NOT_THE_JOB, " ");
  const translated = englishTitle(named);
  const title = named.replace(BOSS, "manager ");
  const english = translated === named ? title : translated.replace(BOSS, "manager ");
  const hit = (english === title ? null : classifyTitle(english)) ?? classifyTitle(title);
  if (hit?.key.endsWith("community manager") && SOCIAL.test(posted))
    return { family: "marketing", occupation: "11-2032.00" };
  const role = titleRole(title);
  // "Salgsdirektør - Cybersecurity"
  const local = role.late && !hit ? localKind(posted) : null;
  if (local) return local;
  const kind = settled(role, hit, english.toLowerCase());
  if (kind.family || kind.occupation) return kind;
  if (saysSoftware(english.toLowerCase()))
    return { family: "engineering", occupation: softwareJob(english.toLowerCase()) };
  const everyday = everydayOccupation(titleParts(english));
  if (everyday) return { family: null, occupation: everyday };
  return localKind(posted) ?? { ...kind, unsaid: ANY_POINTS };
}

const SOFTWARE = /^(?:15-1|11-3021)/;
// What only "manager", "lead" or "security" said: heads of anything, of operations, of projects or of security.
const VAGUE_LEADS = /^(?:15-1|11-3021|11-1021|13-1111|13-1082|11-3013\.01|13-1199\.07)/;
const RESEARCH = "19-4099.00";
const MARKETS =
  /\b(?:equit(?:y|ies)|credit|investments?|funds?|valuation|(?:small|mid|large) caps?|macro|fixed income|trading|commodit\w+|securities|financ\w+|markets?|oil|sovereigns?|fundamental|private capital)\b/;
const ENGINEER = "17-2199.00";
const ENGINEERING_MANAGER = "11-9041.00";
const SOFTWARE_JOBS: readonly (readonly [RegExp, string])[] = [
  [/support|desk|technician/, "15-1232.00"],
  [/manager|director|head|chief|vice president|vp/, "11-3021.00"],
  [/security|cyber/, "15-1212.00"],
  [/administrat|network/, "15-1244.00"],
  [/analyst/, "15-1211.00"],
  [/./, "15-1252.00"],
];

// The field of an occupation that several fields share.
const TOLD: Readonly<Record<string, RoleFamily>> = {
  "15-1299.09": "operations",
  "13-1161.00": "marketing",
  "43-4141.00": "finance",
};
// A "Community Manager" runs blocks of flats, unless the title speaks of posts and followers.
const SOCIAL =
  /\b(?:social|content|influencers?|creators?|brand|developers?|api|freelance|gam(?:es?|ing)|web3|stage|stagiaire|alternan\w+|pr[aá]cti\w*|speaking|french|german|moderaci\w+|pour|per)\b|\b[fhmw]\s?\/\s?[fhmw]\b/i;
const LATE = /^(?:15-1|11-3021|11-3013\.01|13-1199\.07)/;
const GUARDS = /^(?:11-3013\.01|13-1199\.07|33-)/;
// Network, database and system administrators.
const NETWORKS = /^15-12(?:31|4[124])/;

const softwareJob = (text: string) => SOFTWARE_JOBS.find(([word]) => word.test(text))![1];

// The occupation and the kind of role a title was read as, made to agree.
function settled(
  { family, engineer, late }: TitleRole,
  hit: OccupationHit | null,
  text: string,
): JobKind {
  let occupation = hit?.code ?? null;
  // Banks and funds call their analysts so too.
  if (occupation === RESEARCH && hit?.key === "research analyst" && MARKETS.test(text))
    occupation = "13-2051.00";
  // "User Research Analyst", "Sales Consultant, Life"
  if (family && family !== "finance" && (hit?.key === "research analyst" || hit?.key === "life"))
    occupation = null;
  // "Team Lead, DevOps" is no more than that; "Bid Manager (IT Services)" is a bid manager.
  if (late && (!hit || (hit.via === "function" ? VAGUE_LEADS : LATE).test(hit.code)))
    family = "engineering";
  if (engineer) {
    const others =
      engineer === "other"
        ? /^(?:15-|11-3021|13-|11-X|41-X|51-9)/
        : /^(?:15-|11-3021|13-|11-X|51-9)/;
    if (occupation && !others.test(occupation))
      return {
        family: null,
        occupation,
        ...(engineer === "unsaid" && occupation.startsWith("17-") && { unsaid: ANY_POINTS }),
      };
    const code = /manager|director|head/.test(text) ? ENGINEERING_MANAGER : ENGINEER;
    return {
      family: null,
      occupation: code,
      ...(engineer === "unsaid" && { unsaid: ENGINEER_POINTS }),
    };
  }
  if (family === "data" && /^19-[1-3]/.test(occupation ?? ""))
    return { family, occupation: "15-1221.00" };
  if (!family && NETWORKS.test(occupation ?? "")) return { family: "engineering", occupation };
  if (
    !family &&
    hit &&
    occupation === "43-1011.00" &&
    (hit.via === "function" || /\b(?:customer|client|support)\b/.test(hit.key))
  )
    return { family: "support", occupation };
  const told = TOLD[occupation ?? ""];
  if (!family && told) return { family: told, occupation };
  // "Coordinator" and "manager" are said in clinics and labs too.
  if (family === "operations" && /^11-91[12]1/.test(occupation ?? ""))
    return { family: null, occupation };
  // Of computers, not of buildings.
  if (family === "engineering" && GUARDS.test(occupation ?? ""))
    return { family, occupation: softwareJob(text) };
  if (family === "engineering" && !familyFits(family, occupation))
    return { family, occupation: softwareJob(text) };
  // Occupation names call many a job a software one that its title doesn't ("Insights Manager").
  if (
    !family &&
    occupation &&
    SOFTWARE.test(occupation) &&
    narrowestFamily(occupation) === "engineering"
  )
    return { family: null, occupation: null };
  return { family: family && familyFits(family, occupation) ? family : null, occupation };
}

// The words of a title its occupation's name leaves over, levels aside: none in "senior nurse", "night" in "biologist
// night". Null when it names no occupation, or leaves over another one ("plumber astronaut").
export function wordsBesideOccupation(title: string): string[] | null {
  const english = englishTitle(title);
  const read = classifyTitle(english) ? english : title;
  const hit = classifyTitle(read);
  if (!hit) return null;
  if (hit.via === "title") return [];
  const named = new Set(hit.key.split(" "));
  const beside = titleParts(read)
    .flat()
    .filter((word) => !named.has(word) && !RANK_WORDS.has(word));
  return beside.some((word) => classifyTitle(word)) ? null : beside;
}

export const OCCUPATIONS: OccupationReader = {
  read: readTitle,
  neighbours: neighboursOf,
  zone: (code) => occupationOf(code)?.zone ?? null,
};

type SearchRow = { code: string; text: string; words: readonly string[]; own: boolean };
let searchRows: SearchRow[] | null = null;

function rowsToSearch(): SearchRow[] {
  if (searchRows) return searchRows;
  const { keys, byCode } = index();
  const rows: SearchRow[] = [];
  for (const occupation of byCode.values()) {
    for (const label of new Set([titleKey(occupation.name), titleKey(occupation.title)]))
      rows.push({ code: occupation.code, text: label, words: label.split(" "), own: true });
  }
  for (const [key, code] of keys) rows.push({ code, text: key, words: key.split(" "), own: false });
  searchRows = rows;
  return rows;
}

export function searchOccupations(query: string, limit = 8): OccupationOption[] {
  const words = titleKey(englishTitle(query)).split(" ").filter(Boolean);
  if (words.length === 0) return [];
  const typed = words.join(" ");
  const last = words[words.length - 1]!;
  const scores = new Map<string, number>();
  for (const row of rowsToSearch()) {
    if (!row.text.includes(last)) continue;
    const fits = words.every((word, i) =>
      i === words.length - 1 ? row.words.some((w) => w.startsWith(word)) : row.words.includes(word),
    );
    if (!fits) continue;
    const score =
      (row.text === typed ? 300 : row.text.startsWith(typed) ? 200 : 100) +
      (row.own ? 50 : 0) -
      row.text.length / 100;
    if (score > (scores.get(row.code) ?? -1)) scores.set(row.code, score);
  }
  const { byCode } = index();
  return [...scores]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([code]) => {
      const occupation = byCode.get(code)!;
      return { code, name: occupation.name, group: MAJOR_GROUPS[occupation.major] ?? "" };
    });
}

export const MAJOR_GROUPS: Record<string, string> = {
  "11": "Management",
  "13": "Business and finance",
  "15": "Computers and maths",
  "17": "Architecture and engineering",
  "19": "Science",
  "21": "Community and social services",
  "23": "Legal",
  "25": "Education",
  "27": "Arts, design, media and sport",
  "29": "Healthcare practitioners",
  "31": "Healthcare support",
  "33": "Protective services",
  "35": "Food and hospitality",
  "37": "Cleaning and grounds",
  "39": "Personal care and service",
  "41": "Sales",
  "43": "Office and administration",
  "45": "Farming, fishing and forestry",
  "47": "Construction and extraction",
  "49": "Installation, maintenance and repair",
  "51": "Production and manufacturing",
  "53": "Transport and logistics",
  "55": "Military",
};
