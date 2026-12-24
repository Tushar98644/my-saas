import DATA from "@/data/jobs/skills.json";
import { isPlausible } from "@/features/tailor/lib/keywords";
import { termTokens, textTokens } from "@/features/tailor/lib/tokens";

type Skill = {
  label: string;
  forms?: readonly string[];
  cased?: "capital" | "exact";
  context?: "tech" | "word";
};

// A plain name in the file is a skill with no other spelling and no rule.
const VOCABULARY: readonly Skill[] = (DATA as readonly (string | Skill)[]).map((skill) =>
  typeof skill === "string" ? { label: skill } : skill,
);

export const SKILL_LABELS: ReadonlySet<string> = new Set(VOCABULARY.map((skill) => skill.label));

type Entry = {
  label: string;
  cased: Skill["cased"];
  context: Skill["context"];
  spellings: readonly string[];
};

const ENTRIES = new Map<string, Entry>();
let longestTerm = 1;
for (const skill of VOCABULARY) {
  const spellings = [skill.label, ...(skill.forms ?? [])];
  const entry: Entry = {
    label: skill.label,
    cased: skill.cased,
    context: skill.context,
    spellings,
  };
  for (const spelling of spellings) {
    const tokens = termTokens(spelling);
    if (tokens.length === 0) continue;
    longestTerm = Math.max(longestTerm, tokens.length);
    ENTRIES.set(tokens.join(""), entry);
  }
}
const MAX_TOKENS = longestTerm + 1;

// "TS/SCI" is a clearance, and "careers in design" no program.
const NOT_NAMED: Readonly<Record<string, (span: string, after: string) => boolean>> = {
  TypeScript: (span, after) => span === "TS" && /^\s*\/\s*SCI\b|^\s+clearance\b/i.test(after),
  InDesign: (span) => /\s/.test(span),
};

function casedOk(span: string, entry: Entry): boolean {
  if (entry.cased === "exact") return entry.spellings.includes(span);
  if (entry.cased === "capital") return /^\p{Lu}/u.test(span);
  return true;
}

type Hit = { entry: Entry; start: number; end: number };

const LIST_GAP =
  /^[\s,;/&|+()·•]*(?:\p{Lu}[\p{L}\p{N}.+#-]*[\s,;/&|+()]+)?(?:(?:and|or|plus|as well as)[\s,;/&|+()]*){0,2}$/iu;
const MAX_LIST_GAP = 24;
const TECH_BEFORE =
  /(?:\b(?:in|with|using|use|uses|write|writes|writing|written in|coding in|code in|programming in|experience in|proficiency in|proficient in|fluent in|fluency in|knowledge of|familiarity with|familiar with|expertise in|expert in|background in)|\b(?:languages?|skills?|stack|tech(?:nolog(?:y|ies))?|tools?|frameworks?)\s*[:\-–—]|\b(?:engineer|developer|programmer|engineering)s?\s*[,:(\-–—]|\b(?:e\.g\.,?|i\.e\.,?|such as|like|including))\s*$/i;
const TECH_AFTER =
  /^[\s-]*(?:developers?|engineers?|engineering|programming|programmers?|code(?:base)?s?|coding|services?|microservices?|back-?end|language|lang|apps?|applications?|sdks?|apis?|librar(?:y|ies)|packages?|modules?|frameworks?|ecosystem|runtime|toolchain|scripts?|scripting|stack|development|jobs|pipelines?|clusters?|streaming|sql|notebooks?|shiny|on rails|programs?|binaries|tests?|testing|charts?|experience|expertise|knowledge|proficiency|skills)\b/i;
const NOT_TECH_AFTER =
  /^[\s-]*(?:to[\s-]+market|live\b|getter|deep\b|above\b|beyond\b|the extra mile|ahead\b|far\b)/i;
const NOT_TECH_BEFORE = /\b(?:on the|let it|let's|series|vitamin|plan|grade|class|type)\s*$/i;
const VERB_NEXT = /^\s+(?:to|at|in|quickly|fast|swiftly|under|beyond|across|upon)\b/;
const SENTENCE_START = /(?:^|[.!?:;•*\n]|\s[-–—])\s*$/;

function inContext(text: string, hits: readonly Hit[], index: number): boolean {
  const hit = hits[index]!;
  const { entry, start, end } = hit;
  if (!entry.context) return true;
  const span = text.slice(start, end);
  const before = text.slice(Math.max(0, start - 40), start);
  const after = text.slice(end, end + 40);
  if (entry.context === "word") return !(SENTENCE_START.test(before) && VERB_NEXT.test(after));
  if (/['’]s$/.test(span)) return false;
  if (span.toLowerCase() !== entry.label.toLowerCase()) return true;
  if (NOT_TECH_AFTER.test(after) || NOT_TECH_BEFORE.test(before)) return false;
  if (TECH_BEFORE.test(before) || TECH_AFTER.test(after)) return true;
  const inside = (other: Hit) =>
    other !== hit &&
    other.start <= start &&
    other.end >= end &&
    other.end - other.start > end - start;
  if (hits.some((other) => inside(other) && !other.entry.context)) return true;
  const neighbour = (other: Hit | undefined, gap: string) =>
    other !== undefined && gap.length <= MAX_LIST_GAP && LIST_GAP.test(gap);
  const previous = hits.slice(0, index).findLast((other) => other.end <= start);
  const next = hits.slice(index + 1).find((other) => other.start >= end);
  return (
    neighbour(previous, previous ? text.slice(previous.end, start) : "") ||
    neighbour(next, next ? text.slice(end, next.start) : "")
  );
}

export function findSkills(text: string, max = Number.POSITIVE_INFINITY): string[] {
  const tokens = textTokens(text);
  const hits: Hit[] = [];
  for (let i = 0; i < tokens.length; i++) {
    const first = tokens[i]!;
    if ((tokens[i - 1]?.end ?? -1) > first.start) continue;
    let squashed = "";
    for (let j = i; j < tokens.length && j < i + MAX_TOKENS; j++) {
      const token = tokens[j]!;
      if (j > i && !token.joined) break;
      squashed += token.value;
      if ((tokens[j + 1]?.start ?? Number.POSITIVE_INFINITY) < token.end) continue;
      const entry =
        ENTRIES.get(squashed) ??
        (token.value.endsWith("js") ? ENTRIES.get(squashed.slice(0, -2)) : undefined);
      if (!entry) continue;
      const span = text.slice(first.start, token.end);
      if (
        isPlausible(text, first.start, token.end, entry.label) &&
        casedOk(span, entry) &&
        !NOT_NAMED[entry.label]?.(span, text.slice(token.end, token.end + 12))
      ) {
        hits.push({ entry, start: first.start, end: token.end });
      }
    }
  }
  const found = new Set<string>();
  for (let index = 0; index < hits.length && found.size < max; index++) {
    const { label } = hits[index]!.entry;
    if (!found.has(label) && inContext(text, hits, index)) found.add(label);
  }
  return [...found];
}

export function knownSkills(labels: readonly string[]): string[] {
  return [...new Set(labels.filter((label) => SKILL_LABELS.has(label)))];
}
