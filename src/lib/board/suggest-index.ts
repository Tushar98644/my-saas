import { COUNTRY_CODES, countryName } from "@/lib/eligibility/places";
import { cityById, cityKey } from "@/lib/geo/cities";
import { cityNameOf, namesOfCity } from "@/lib/geo/geocode";
import { packOccupation, toMinutes } from "@/lib/job-feed/codes";
import { occupationCodes, occupationOf } from "@/lib/job-feed/occupations";
import { TECH_NAMES } from "@/lib/job-feed/occupations/tech";
import { FRESH_FOR_MS } from "@/lib/job-feed/packs";
import { plainName } from "@/lib/job-feed/public-pages";
import { searchWords } from "@/lib/job-feed/normalize";
import { plainRole } from "./display";
import { COUNTRY_ALIASES, placeLabel, type Prepared } from "./search";

// What the search boxes can offer, worked out once per run from the prepared scan: the role names, companies, cities
// and countries with open jobs, by every word they can be found by. A keystroke is then a binary search, not a scan.

export type SuggestKind = "role" | "company" | "city" | "country" | "remote";
export type Entry = {
  kind: SuggestKind;
  label: string;
  // About how many jobs it has, for picking candidates; the counts shown are the search's own (suggest.ts).
  weight: number;
  // Offered before anything is typed.
  popular: boolean;
};

// One way to find an entry: text typed at its start matches. `first`: at the start of its name, not a later word.
type Key = { text: string; entry: Entry; first: boolean; exact: boolean };

export type SuggestIndex = {
  what: Key[];
  where: Key[];
  // Role names, whole ("chief of staff"), and the words in them.
  roles: ReadonlySet<string>;
  roleWords: ReadonlySet<string>;
  // Every company name's first words, two or more, as far as its whole name ("bank of", "bank of london").
  companyStarts: ReadonlySet<string>;
  // Words a query may use rightly: role, skill and company words, with the jobs behind them.
  words(): ReadonlyMap<string, { weight: number; known: boolean }>;
};

const SHORT_NAMES: Record<string, string> = {
  ai: "AI",
  aml: "AML",
  api: "API",
  bdr: "BDR",
  bi: "BI",
  bizops: "BizOps",
  cdl: "CDL",
  ceo: "CEO",
  cna: "CNA",
  coo: "COO",
  crm: "CRM",
  csm: "CSM",
  cto: "CTO",
  cx: "CX",
  devops: "DevOps",
  devrel: "DevRel",
  devsecops: "DevSecOps",
  erp: "ERP",
  etl: "ETL",
  finops: "FinOps",
  gtm: "GTM",
  hca: "HCA",
  hgv: "HGV",
  hr: "HR",
  hrbp: "HRBP",
  ios: "iOS",
  it: "IT",
  kyc: "KYC",
  lgv: "LGV",
  llm: "LLM",
  ml: "ML",
  mle: "MLE",
  mlops: "MLOps",
  pmo: "PMO",
  pr: "PR",
  qa: "QA",
  revops: "RevOps",
  rgn: "RGN",
  rmn: "RMN",
  rn: "RN",
  sdet: "SDET",
  sdr: "SDR",
  sem: "SEM",
  seo: "SEO",
  soc: "SOC",
  sre: "SRE",
  tam: "TAM",
  ui: "UI",
  ux: "UX",
  vp: "VP",
};
const labelOf = (name: string) =>
  name
    .split(" ")
    .map(
      (word, i) =>
        SHORT_NAMES[word] ?? (i === 0 ? word.charAt(0).toUpperCase() + word.slice(1) : word),
    )
    .join(" ");

// Short forms people type for a role name.
const ROLE_ALIASES: Record<string, string> = {
  swe: "software engineer",
  sde: "software engineer",
  dev: "software developer",
  fe: "frontend engineer",
  be: "backend engineer",
  pm: "product manager",
  ae: "account executive",
  am: "account manager",
  ba: "business analyst",
  da: "data analyst",
  ds: "data scientist",
  mle: "machine learning engineer",
  ml: "machine learning engineer",
  hr: "hr manager",
  rn: "registered nurse",
  cos: "chief of staff",
  ea: "executive assistant",
  tpm: "technical program manager",
  em: "engineering manager",
  cs: "customer success manager",
};
const CITY_ALIASES: Record<string, string[]> = {
  "los angeles": ["la"],
  washington: ["dc"],
  philadelphia: ["philly"],
  "ho chi minh city": ["hcmc"],
};

// Names for an O*NET occupation the board's own role names lack: "Registered Nurse" as it is, and each whole name in
// "Zoologist or Wildlife Biologist"; names nobody types into a search box are left out.
function occupationLabels(name: string): string[] {
  const plain = plainRole(name);
  const parts = plain.split(" or ");
  const usable =
    parts.length === 1 ? parts : parts.length === 2 && !parts[0]!.includes(" ") ? parts : [];
  return usable
    .filter((part) => !/[,/]|--/.test(part) && part.split(" ").length <= 4)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1));
}

// main: its occupation's most used name, the one an empty box offers.
// One word that finds every kind of it: "designer" is product, brand and graphic designers.
const PLAIN_ROLES = new Set(
  (
    "engineer developer designer manager analyst scientist researcher architect consultant accountant recruiter " +
    "writer editor nurse therapist teacher tutor driver chef technician mechanic electrician cleaner assistant " +
    "administrator coordinator director"
  ).split(" "),
);

type RoleName = { name: string; label: string; occ: number; share: number; main: boolean };
let roleNames: RoleName[] | null = null;

function allRoleNames(): RoleName[] {
  if (roleNames) return roleNames;
  const out = new Map<string, RoleName>();
  const place = new Map<string, number>();
  // An occupation's names come most used first.
  for (const [name, code] of TECH_NAMES) {
    const at = place.get(code) ?? 0;
    place.set(code, at + 1);
    const key = searchWords(name);
    if (!out.has(key))
      out.set(key, {
        name: key,
        label: labelOf(name),
        occ: packOccupation(code),
        share: 1 / (1 + at / 2),
        main: at === 0,
      });
  }
  for (const code of occupationCodes()) {
    if (place.has(code)) continue;
    for (const label of occupationLabels(occupationOf(code)!.name)) {
      const key = searchWords(label);
      if (key && !out.has(key))
        out.set(key, { name: key, label, occ: packOccupation(code), share: 1, main: true });
    }
  }
  roleNames = [...out.values()];
  return roleNames;
}

const MAX_LABEL = 80;

export function buildSuggestIndex(prep: Prepared, now: number): SuggestIndex {
  const { scan, skillNames } = prep.data;
  const fresh = toMinutes(now - FRESH_FOR_MS);
  const perOcc = new Map<number, number>();
  const perCompany = new Uint32Array(prep.companyList.length);
  const perCity = new Map<number, number>();
  const perCountry = new Uint32Array(COUNTRY_CODES.length);
  const perSkill = new Map<number, number>();
  let remote = 0;
  for (const i of prep.order) {
    if (scan.posted[i]! < fresh) break;
    const occ = scan.occ[i]!;
    if (occ > 0) perOcc.set(occ, (perOcc.get(occ) ?? 0) + 1);
    if (prep.companyOf[i]! >= 0) perCompany[prep.companyOf[i]!]!++;
    if (prep.cityCountry[i]! >= 0)
      perCity.set(scan.city[i]!, (perCity.get(scan.city[i]!) ?? 0) + 1);
    if (prep.country[i]! >= 0) perCountry[prep.country[i]!]!++;
    if (prep.workplace[i] === 1) remote++;
    for (let k = scan.skillAt[i]!; k < scan.skillAt[i + 1]!; k++)
      perSkill.set(scan.skills[k]!, (perSkill.get(scan.skills[k]!) ?? 0) + 1);
  }

  const what: Key[] = [];
  const where: Key[] = [];
  // Findable by its name and from each later word of it; and by its other names, whole or from their start.
  const add = (keys: Key[], entry: Entry, name: string, others: readonly string[] = []) => {
    if (!name || entry.label.length > MAX_LABEL) return;
    const words = name.split(" ");
    words.forEach((_, at) => {
      keys.push({ text: words.slice(at).join(" "), entry, first: at === 0, exact: false });
    });
    // A short form only counts whole: "us" is the United States, "u" is not.
    for (const other of others)
      keys.push({ text: other, entry, first: true, exact: other.length <= 3 });
  };

  const roles = new Set<string>();
  const roleWords = new Set<string>();
  const aliasesOf = new Map<string, string[]>();
  for (const [alias, name] of Object.entries(ROLE_ALIASES))
    aliasesOf.set(name, [...(aliasesOf.get(name) ?? []), alias]);
  const openRoles: { name: string; weight: number }[] = [];
  const plain = new Map<string, Set<number>>();
  for (const { name, label, occ, share, main } of allRoleNames()) {
    roles.add(name);
    const last = name.slice(name.lastIndexOf(" ") + 1);
    if (PLAIN_ROLES.has(last)) (plain.get(last) ?? plain.set(last, new Set()).get(last)!).add(occ);
    if (PLAIN_ROLES.has(name)) continue;
    for (const word of name.split(" ")) roleWords.add(word);
    const weight = (perOcc.get(occ) ?? 0) * share;
    if (weight === 0) continue;
    openRoles.push({ name, weight });
    add(what, { kind: "role", label, weight, popular: main }, name, aliasesOf.get(name));
  }

  for (const [name, occs] of plain) {
    let weight = 0;
    for (const occ of occs) weight += perOcc.get(occ) ?? 0;
    roles.add(name);
    roleWords.add(name);
    if (weight === 0) continue;
    openRoles.push({ name, weight });
    add(what, { kind: "role", label: labelOf(name), weight, popular: false }, name);
  }

  const companyStarts = new Set<string>();
  const openCompanies: { name: string; weight: number }[] = [];
  prep.companyList.forEach(({ name: posted }, at) => {
    if (perCompany[at] === 0) return;
    const label = plainName(posted);
    const name = searchWords(label);
    if (!name) return;
    const words = name.split(" ").slice(0, 6);
    for (let size = 2; size <= words.length; size++)
      companyStarts.add(words.slice(0, size).join(" "));
    openCompanies.push({ name, weight: perCompany[at]! });
    add(what, { kind: "company", label, weight: perCompany[at]!, popular: false }, name);
  });

  if (remote > 0)
    add(where, { kind: "remote", label: "Remote", weight: remote, popular: true }, "remote", [
      "wfh",
    ]);
  perCountry.forEach((weight, at) => {
    if (weight === 0) return;
    const code = COUNTRY_CODES[at]!;
    const label = countryName(code);
    const others = Object.keys(COUNTRY_ALIASES).filter((alias) => COUNTRY_ALIASES[alias] === code);
    add(where, { kind: "country", label, weight, popular: true }, cityKey(label), [
      code.toLowerCase(),
      ...others,
    ]);
  });
  // Cities of one name in one country read as one place ("Springfield, IL" and "Springfield, MA" stay two).
  const cities = new Map<string, { name: string; weight: number }>();
  for (const [id, weight] of perCity) {
    const city = cityById(id)!;
    const label = placeLabel(id)!;
    // "Singapore" is the country's own entry.
    if (cityKey(city.name) === cityKey(countryName(city.country))) continue;
    const known = cities.get(label);
    if (known) known.weight += weight;
    else cities.set(label, { name: cityKey(city.name), weight });
  }
  for (const [label, { name, weight }] of cities) {
    const others = namesOfCity(cityNameOf(name)).filter((other) => other !== name);
    add(where, { kind: "city", label, weight, popular: true }, name, [
      ...others,
      ...(CITY_ALIASES[name] ?? []),
    ]);
  }
  const byText = (a: Key, b: Key) => (a.text < b.text ? -1 : a.text > b.text ? 1 : 0);
  what.sort(byText);
  where.sort(byText);

  let words: Map<string, { weight: number; known: boolean }> | null = null;
  return {
    what,
    where,
    roles,
    roleWords,
    companyStarts,
    words() {
      if (words) return words;
      const out = new Map<string, { weight: number; known: boolean }>();
      const count = (text: string, weight: number, known: boolean) => {
        for (const word of new Set(text.split(" "))) {
          const entry = out.get(word);
          if (!entry) out.set(word, { weight, known });
          else {
            entry.weight += weight;
            entry.known ||= known;
          }
        }
      };
      for (const { name, weight } of openRoles) count(name, weight, true);
      for (const [id, weight] of perSkill) {
        const name = skillNames.get(id);
        if (name) count(searchWords(name), weight, true);
      }
      for (const { name, weight } of openCompanies) count(name, weight, false);
      out.delete("");
      words = out;
      return out;
    },
  };
}

const built = new WeakMap<Prepared, SuggestIndex>();

// The run's index, built on its first use.
export function suggestIndexFor(prep: Prepared, now: number): SuggestIndex {
  let index = built.get(prep);
  if (!index) built.set(prep, (index = buildSuggestIndex(prep, now)));
  return index;
}

// A name's start counts for more than a later word of it.
const FIRST_TIMES = 3;

export type Candidate = { entry: Entry; whole: boolean; score: number };

// The entries the typed text (folded like the keys) starts a word of, best first: a whole name or short form, then
// by jobs. With nothing typed, the popular ones with the most jobs.
export function candidatesFor(keys: readonly Key[], typed: string, limit: number): Candidate[] {
  let low = 0;
  let high = keys.length;
  while (low < high) {
    const mid = (low + high) >> 1;
    if (keys[mid]!.text < typed) low = mid + 1;
    else high = mid;
  }
  const best = new Map<Entry, Candidate>();
  for (let at = low; at < keys.length; at++) {
    const { text, entry, first, exact } = keys[at]!;
    if (!text.startsWith(typed)) break;
    if (typed === "" ? !first || !entry.popular : exact && text !== typed) continue;
    const whole = first && text === typed;
    const score = entry.weight * (first ? FIRST_TIMES : 1);
    const known = best.get(entry);
    if (!known || (whole && !known.whole) || (whole === known.whole && score > known.score))
      best.set(entry, { entry, whole, score });
  }
  return [...best.values()].sort(better).slice(0, limit);
}

export const better = (a: Candidate, b: Candidate) =>
  Number(b.whole) - Number(a.whole) ||
  b.score - a.score ||
  a.entry.label.localeCompare(b.entry.label);
