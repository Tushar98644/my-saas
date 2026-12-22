import type { EmploymentType } from "../types";
import { titleLevel } from "../match/level";

// A job's type, only where its title, its board or its post says one. Open to both full-time and part-time people is a
// type of its own ("Vollzeit oder Teilzeit").
export type StatedType = EmploymentType | "full_or_part";

const any = (words: string) =>
  new RegExp(String.raw`(?<![\p{L}\p{N}])(?:${words})(?![\p{L}\p{N}])`, "iu");

// "Full or part time", "Voll- oder Teilzeit": the first word alone counts before the other.
const JOINED = String.raw`[\s-]{0,2}(?:and|or|&|/|,|und|oder|u\.|o\.)?[\s-]{0,2}`;
const FULL = String.raw`full[\s-]?time|full(?=${JOINED}part)|vollzeit\p{L}*|voll(?=${JOINED}teil)|temps[\s-](?:plein|complet)|tiempo completo|jornada completa|tempo (?:integral|pieno|inteiro)|full[\s-]?tijd|voltijds?|heltid\p{L}*|fuldtid|pełny etat|pełen etat|plný úvazek|全職|フルタイム`;
const PART = String.raw`part[\s-]?time|part(?=${JOINED}full)|teilzeit\p{L}*|teil(?=${JOINED}voll)|temps[\s-]partiel|mi-temps|tiempo parcial|medio tiempo|media jornada|jornada parcial|meio per[ií]odo|tempo parcial|part[\s-]?tijd|deeltijds?|deltid\p{L}*|niepełny etat|zkrácený úvazek|mini-?job|geringfügig\p{L}*|兼職`;
const TEMPORARY = String.raw`temporary(?! (?:works|structures|traffic|housing))|temp|seasonal|(?:fixed|limited)[\s-]?term|befristet\p{L}*|cdd|dur[ée]e d[ée]termin[ée]e|contrato por obra|int[ée]rim(?:aire)?(?! (?:solutions|health))|vikariat|(?:maternity|parental|paternity)(?: leave)? cover|elternzeitvertretung|tempor(?:[aä]r|aire|ário|ária)|(?<!spatio[\s-])temporal(?! \p{L})|(?:contrato|trabajo|empleo|puesto|jornada) temporal|saison(?:nier|kraft)|sommerjob|ferienjob|sommarjobb`;
// Not a kind of work or a law: "Job Category: Contract Management", "Service Contract Act".
const CONTRACT = String.raw`contract(?:or|ing)?(?! (?:act|admin|manage|sales|specialist)\p{L}*)|freelance\p{L}*|1099|c2h`;
// Says nothing about the hours, nor, beside its opposite, how long the job lasts: "Permanent contract", "CDI ou CDD".
const LASTING = String.raw`permanent|regular|unbefristet\p{L}*|indefinite|indefinido|open[\s-]ended|titulaire|cdi`;
const EITHER = String.raw`/|or|ou|oder|o|y|e|und|and|&`;
const NO_TYPE = new RegExp(
  String.raw`(?<!\p{L})(?:(?:${TEMPORARY})\s*(?:${EITHER})\s*)?(?:${LASTING})(?:[\s-]+contract)?(?:\s*(?:${EITHER})\s*(?:${TEMPORARY}))?(?!\p{L})`,
  "giu",
);

type Words = readonly (readonly [EmploymentType, RegExp])[];
const FIELD: Words = [
  ["internship", any(String.raw`intern(?:ship)?s?|praktik(?:um|ant\p{L}*)|stage|stagiaire|co-op`)],
  ["part_time", any(PART)],
  ["temporary", any(TEMPORARY)],
  ["contract", any(CONTRACT)],
  ["full_time", any(FULL)],
];
const IS_FULL = any(FULL);
// In a title "Contract" and "Temp" are also kinds of work ("Contract Manager", "Temp Controller").
const TITLE: Words = [
  ["part_time", any(PART)],
  ["temporary", any(TEMPORARY.replace("|temp|", "|"))],
  [
    "contract",
    /\bindependent contractor\b|\(contract(?:or)?\)|(?:-|–|,|\|) contract(?:or)?$|\b\d{1,2}[\s-]months? contract\b|\bfreelancer?\b/i,
  ],
  ["full_time", IS_FULL],
];

const HOURS: Words = [
  ["part_time", any(PART)],
  ["full_time", IS_FULL],
];

const HOURS_WORD =
  /(?:full|part)[\s-]time|(?:voll|teil)zeit|\bcdd\b|durée déterminée|contrato temporal/gi;
const NEAR = 70;
const SENTENCE: Words = [
  ["part_time", any(PART)],
  [
    "temporary",
    any(
      String.raw`temporary|seasonal|(?:fixed|limited)[\s-]?term|cdd|durée déterminée|contrato temporal|befristet\p{L}*`,
    ),
  ],
  ["full_time", IS_FULL],
];

// The first kind named: a part-time seasonal job is part-time, a full-time seasonal one seasonal.
function read(words: Words, text: string): StatedType | null {
  const type = words.find(([, word]) => word.test(text))?.[0] ?? null;
  return type === "part_time" && IS_FULL.test(text) ? "full_or_part" : type;
}

// The type a board's own field or a labelled line names: "FullTime", "fulltime_permanent", "Regular Part-time".
export const typeFrom = (value: string | null | undefined): StatedType | null =>
  value ? read(FIELD, value.replaceAll("_", " ").replace(NO_TYPE, " ")) : null;

// An employer's word in a post, not "Employment: we are an early stage startup".
const TEXT_INTERNSHIP =
  /^\P{L}*(?:(?:paid|unpaid|summer|student|full[\s-]time|part[\s-]time|temporary)[\s,/-]+)*(?:intern(?:ship)?|praktik(?:um|ant\p{L}*)|stage|stagiaire|co-op)(?![\p{L}\p{N}])/iu;

// "Employment Type: Full-time", "Position status - Regular Full Time", "Beschäftigungsart: Teilzeit".
const LABELLED =
  /(?:^|\n)[ \t*•\-–]*(?:(?:job|employment|position|work|time|contract|schedule|worker|assignment|appointment|hire|employee)[ \t]?(?:type|status|category|classification|schedule|basis|time)|type of (?:job|employment|contract|position|work|hire)|full(?:[\s-]time)?(?: or |\/)part[\s-]time|schedule (?:&|and) hours|(?:work )?schedule|commitment|employment|beschäftigungsart|anstellungsart|arbeitszeit(?:modell)?|anstellungsverh[äa]ltnis|vertragsart|umfang|type de contrat|temps de travail|tipo d[ei] (?:contrato|contrata(?:ção|cao)|empleo|jornada|contratto)|jornada|orario|dienstverband|omfattning|anställningsform|arbeidstid|rodzaj umowy|wymiar(?: czasu)? pracy)[ \t*]*(?:[:–-][ \t*]*\n?|\n)[ \t*]*([^\n]{2,70})/giu;
// "This is a full-time, 40 hours a week job", a line that starts "Full-time role", "Festanstellung in Vollzeit",
// "Contrat CDD". Read with what follows, which may name the other: "full-time or part-time".
const SAID = new RegExp(
  String.raw`(?<!\p{L})(?:this is an? (?:[\p{L}-]+,? ){0,4}?(?:full|part)[\s-]time(?! equivalent)|(?:this|the) (?:position|role|job) is (?:a )?(?:[\p{L}-]+,? ){0,3}?(?:full|part)[\s-]time|(?<=\n[^\p{L}\n]*)(?:full|part)[\s-]time(?:,? [\p{L}-]+){0,2} (?:position|role|job)(?!\p{L})|\p{L}*(?:anstellung|arbeitsverhältnis|arbeitsvertrag|stelle|position|job) in (?:voll|teil)zeit|(?:voll|teil)zeit(?:stelle|anstellung|position|job)|contrat (?:en |de type )?(?:cdd|à durée déterminée)|contrato temporal)[^\n.;]{0,40}`,
  "giu",
);

// Only labelled lines, else a sentence about this job: "full-time and part-time" in running text is often about benefits.
function textType(text: string): StatedType | null {
  const said = new Set<StatedType>();
  for (const [, value] of text.matchAll(LABELLED)) {
    const type = typeFrom(value);
    if (type && (type !== "internship" || TEXT_INTERNSHIP.test(value!))) said.add(type);
  }
  if (said.size === 0) {
    for (const { index } of text.matchAll(HOURS_WORD)) {
      const near = `${index < NEAR ? "\n" : ""}${text.slice(Math.max(0, index - NEAR), index + NEAR)}`;
      for (const [words] of near.matchAll(SAID)) {
        const type = read(SENTENCE, words.replace(NO_TYPE, " "));
        if (type) said.add(type);
      }
    }
  }
  // "Full-time" beside "Temporary": the narrower says more. Any other two lines disagree.
  if (said.size === 2) said.delete("full_time");
  return said.size === 1 ? [...said][0]! : null;
}

const WORKING_STUDENT = /werkstud|working student/i;
// Work beside school or a first job under a contract of its own, which boards file as an internship.
const APPRENTICE =
  /alternan|apprenti|dual(?:es?|er)? stud|ausbildung|auszubild|(?<!\p{L})(?:azubi|lehrling|lehrstelle|l[äa]rling|leerling|trainee)/iu;

// A job's type: an intern's title first (boards file many as full-time), then the board's field, then what the title and
// the post say.
export function jobType(title: string, board: StatedType | null, text: string): StatedType | null {
  if (titleLevel(title) === "intern")
    return WORKING_STUDENT.test(title) ? "part_time" : "internship";
  const own = title.replace(NO_TYPE, " ");
  if (board === "internship" && APPRENTICE.test(title)) return read(TITLE, own);
  // Hours in the title beat the board's: boards file "Budtender Part Time" as full-time.
  if (board === "full_time" || board === "part_time" || board === "full_or_part")
    return read(HOURS, title) ?? board;
  const type = board ?? read(TITLE, own) ?? textType(text);
  // "Contrato indefinido" in the title, "contrato temporal" in the post.
  if (type === "temporary" && !board && own !== title) return null;
  return type === "internship" && APPRENTICE.test(title) ? null : type;
}
