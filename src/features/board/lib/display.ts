import { countryName, findPlaces } from "@/features/eligibility/lib/places";
import { searchAreas } from "@/features/jobs/lib/geo/areas";
import { cityById } from "@/features/jobs/lib/geo/cities";

// What the board shows of a job's title and place: the stored text, tidied for reading. Matching and search keep
// the text as posted.

// ---- Titles.

// "(m/w/d)", "(f/m/d)", "(w/m/x)", "(H/F)", "m/w/d", "(all genders)", "(gn)".
const GENDER =
  /\s*[([]\s*(?:[mwfdxhd*]\s*[/|,]\s*){1,3}[mwfdxhd*]\s*[)\]]|\s*\b[mwf]\s*\/\s*[mwf]\s*\/\s*[dx]\b|\s*[([]\s*(?:all genders?|gn\*?|alle geschlechter|d\/f\/m|any gender)\s*[)\]]/gi;
// "80k-100k", "€60,000 - €80,000", "$90-110k", "60.000-80.000 €".
const PAY =
  /\s*[-–|,]?\s*(?:[$€£]\s?)?\d{2,3}(?:[.,]\d{3})?\s?[kK]?\s*(?:[-–]|to|bis)\s*(?:[$€£]\s?)?\d{2,3}(?:[.,]\d{3})?\s?[kK]?(?:\s?(?:€|EUR|USD|GBP|\$|£))?(?=\s*(?:$|[|,)\]–-]))/g;
// "#896", "(Req #1234)", "(Job ID: 5512)", "[R-10234]".
const REQ =
  /\s*[([]\s*(?:req(?:uisition)?\.?|job(?:\s*id)?|id|ref\.?)\s*[#:.]?\s*[a-z]?-?\d{3,}\s*[)\]]|\s*(?:^|(?<=\s))#\s?\d{2,}\b|\s*[([]\s*[a-z]{1,2}-?\d{4,}\s*[)\]]/gi;

// Acronyms some boards write as words ("Bi Analyst", "Ux Designer").
const ACRONYMS: Record<string, string> = {
  bi: "BI",
  ai: "AI",
  ml: "ML",
  qa: "QA",
  ux: "UX",
  ui: "UI",
  hr: "HR",
  seo: "SEO",
  sem: "SEM",
  crm: "CRM",
  erp: "ERP",
  aws: "AWS",
  gcp: "GCP",
  api: "API",
  sdk: "SDK",
  sre: "SRE",
  gtm: "GTM",
  ios: "iOS",
  b2b: "B2B",
  b2c: "B2C",
  saas: "SaaS",
  devops: "DevOps",
  hris: "HRIS",
  rn: "RN",
  lpn: "LPN",
  cdl: "CDL",
  vp: "VP",
  svp: "SVP",
  evp: "EVP",
  cfo: "CFO",
  cto: "CTO",
  ceo: "CEO",
  coo: "COO",
  cmo: "CMO",
};
// "It" and "Ar" are words too: only before the role they shorten.
const BEFORE_ROLE =
  /^(?:support|manager|specialist|technician|administrator|analyst|engineer|project|operations|security|help|director|consultant|clerk|accountant|coordinator|lead|architect|auditor|service|services|systems?)$/i;

function fixCase(title: string): string {
  const words = title.split(/(\s+|[/,()&-])/);
  return words
    .map((word, i) => {
      if (!/^[A-Z][a-z0-9]+$/.test(word) && !/^[a-z][a-z0-9]+$/.test(word)) return word;
      const lower = word.toLowerCase();
      if (lower === "it" || lower === "ar" || lower === "ap") {
        const next = words.slice(i + 1).find((part) => part.trim() && !/^[/,()&-]$/.test(part));
        return word === "It" || word === "Ar" || word === "Ap"
          ? next && BEFORE_ROLE.test(next)
            ? lower.toUpperCase()
            : word
          : word;
      }
      const fixed = ACRONYMS[lower];
      // Only a word written with a capital (or one alone) is a board's casing slip; "ai" inside prose stays.
      return fixed && /^[A-Z]/.test(word) ? fixed : word;
    })
    .join("");
}

// Workplace and place words that may trail a title: "| UK | Remote", "- Remote", "(Remote - France)".
const WORKPLACE_WORDS =
  /\b(?:remote|hybrid|on-?site|onsite|in[- ]office|fully|100%|only|based|first|home|wfh|anywhere|worldwide|global|or|and|in|from|position|role|job|friendly|possible|optional|ok|time ?zones?)\b|[&/+,%:]/gi;

function placeLike(segment: string, cities: boolean): boolean {
  const text = segment.trim();
  if (!text || text.length > 60) return false;
  const words = text.replace(WORKPLACE_WORDS, " ").replace(/\s+/g, " ").trim();
  if (!words) return /\b(?:remote|hybrid|on-?site|onsite|anywhere|worldwide)\b/i.test(text);
  const spots = findPlaces(words, { cities });
  let rest = words;
  for (const spot of spots) rest = rest.replace(spot.text, " ");
  return spots.length > 0 && !/\p{L}{2,}/u.test(rest.replace(/\b(?:us|uk|eu|usa)\b/gi, " "));
}

export function displayTitle(title: string): string {
  let text = title.replace(GENDER, " ").replace(REQ, " ").replace(PAY, " ");
  // Parentheses that only say where or how: "(Remote)", "(Hybrid)", "(Remote - France)".
  text = text.replace(/\s*\(([^()]*)\)/g, (whole, inner: string) =>
    placeLike(inner, false) ? " " : whole,
  );
  // Trailing "| UK | Remote" and "- Remote" parts.
  for (;;) {
    const pipe = /\s+\|\s+([^|]*)$/.exec(text);
    if (pipe && placeLike(pipe[1]!, true)) {
      text = text.slice(0, pipe.index);
      continue;
    }
    const dash = /\s+[-–—]\s+([^-–—]*)$/.exec(text);
    if (dash && placeLike(dash[1]!, false)) {
      text = text.slice(0, dash.index);
      continue;
    }
    break;
  }
  text = text
    .replace(/\(\s*\)|\[\s*\]/g, " ")
    .replace(/\s+/g, " ")
    .replace(/(?:\s*[-–—|,:;/]\s*)+$/, "")
    .replace(/^(?:\s*[-–—|,:;/]\s*)+/, "")
    .trim();
  return fixCase(text || title.trim());
}

// ---- Places.

const SHORT_COUNTRY: Record<string, string> = {
  "united states": "US",
  "united states of america": "US",
  usa: "US",
  "u.s.": "US",
  "u.s.a.": "US",
  us: "US",
  "united kingdom": "UK",
  uk: "UK",
  gb: "UK",
  "great britain": "UK",
  "united arab emirates": "UAE",
  uae: "UAE",
};
const REMOTE_HEAD =
  /^(?:fully\s+|100%\s+)?remote(?:ly)?(?:\s*[-–:,/]\s*|\s+(?:in|from|within)\s+|\s+|$)/i;
const REMOTE_TAIL = /(?:\s*[-–:,/]\s*|\s+)\(?(?:fully\s+)?remote\)?$/i;
const ANYWHERE = /^(?:anywhere|worldwide|global(?:ly)?|work from anywhere)$/i;
const NOISE = /\b(?:only|based(?: in)?|hybrid|on-?site|onsite|in[- ]office|office)\b/gi;
const JUNK_END = /[\s,;:.\-–—|·/]+$/;
const JUNK_START = /^[\s,;:.\-–—|·/]+/;

const fold = (text: string) => text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();

export function shortCountry(item: string): string {
  return SHORT_COUNTRY[item.toLowerCase()] ?? item;
}

export function cityLabel(cityId: number): string | null {
  const city = cityById(cityId);
  if (!city) return null;
  if ((city.country === "US" || city.country === "CA") && /^[A-Z]{2}$/.test(city.admin))
    return `${city.name}, ${city.admin}`;
  const country = shortCountry(countryName(city.country));
  return `${city.name}, ${country}`;
}

const isCountryWord = (part: string) => {
  const text = part.trim();
  if (!text) return false;
  if (SHORT_COUNTRY[text.toLowerCase()]) return true;
  const spots = findPlaces(text);
  return spots.length === 1 && spots[0]!.text.length >= text.length - 1;
};

const COUNTRY_FIRST = /^([A-Z]{2}|USA),\s*([^,]+),\s*([^,]+)$/;

function countryFirst(text: string): string | null {
  const match = COUNTRY_FIRST.exec(text);
  if (!match) return null;
  const country = match[1] === "USA" ? "US" : match[1]!;
  const state = fold(match[2]!.trim());
  const area = searchAreas(state, 8).find(
    (found) => found.country === country && fold(found.name) === state,
  );
  if (!area) return null;
  const town = match[3]!.trim();
  return (country === "US" || country === "CA") && /^[A-Z]{2}$/.test(area.admin)
    ? `${town}, ${area.admin}`
    : `${town}, ${shortCountry(countryName(country))}`;
}

export type PlaceFacts = { city?: number };

// One short place: "Remote, US or Canada", "Maplewood, MN", "Erfurt, Heilbronn", "Lübeck, Germany +2".
export function displayPlace(location: string, facts: PlaceFacts = {}): string {
  const raw = location
    .replace(/\(([^()]*)\)/g, (_, inner: string) => ` · ${inner.replace(/\s*\|\s*/g, " · ")} · `)
    .split(/\s*[·•|;]\s*/);
  let remote = false;
  let anywhere = false;
  const city = facts.city ? cityById(facts.city) : undefined;
  const cityNames = city ? [fold(city.name), fold(city.ascii)] : [];
  let cityUsed = false;
  const places = raw.filter((part) => {
    const text = part.replace(JUNK_START, "").replace(JUNK_END, "").trim();
    return text && !/^(?:fully\s+|100%\s+)?remote(?:ly)?$/i.test(text) && !ANYWHERE.test(text);
  }).length;
  const items: string[] = [];
  for (const part of raw) {
    let text = part.replace(JUNK_START, "").replace(JUNK_END, "").trim();
    if (!text) continue;
    const original = fold(text);
    // A cut-off end ("Lübeck-Ci…"): drop the cut part.
    if (text.includes("…")) {
      text = text
        .split(",")
        .filter((piece) => !piece.includes("…"))
        .join(",")
        .replace(JUNK_END, "")
        .trim();
    }
    const head = REMOTE_HEAD.exec(text);
    if (head) {
      remote = true;
      text = text.slice(head[0].length);
    }
    const tail = REMOTE_TAIL.exec(text);
    if (tail) {
      remote = true;
      text = text.slice(0, tail.index);
    }
    text = text
      .replace(NOISE, " ")
      .replace(/\s+/g, " ")
      .replace(JUNK_START, "")
      .replace(JUNK_END, "")
      .trim();
    if (ANYWHERE.test(text)) {
      anywhere = true;
      continue;
    }
    // The job's city, written as the board writes it ("US, Minnesota, Maplewood", "Cincinnati, OH"): its name.
    if (city && cityNames.some((name) => name && original.includes(name))) {
      // Among other places, its name alone ("Erfurt, Heilbronn"); alone, with its state or country.
      if (!cityUsed) items.push(places > 1 ? city.name : (cityLabel(city.id) ?? text));
      cityUsed = true;
      continue;
    }
    if (!text) continue;
    // Workday's "US, Missouri, Nevada": country, state, town.
    const reversed = countryFirst(text);
    if (reversed) {
      items.push(reversed);
      continue;
    }
    // "Austria, Croatia, Germany": one item a country.
    const pieces = text.split(/\s*,\s*/);
    if (pieces.length > 1 && pieces.every(isCountryWord)) items.push(...pieces.map(shortCountry));
    else items.push(shortCountry(text));
  }
  const seen = new Set<string>();
  const unique = items.filter((item) => {
    const key = fold(item);
    if (!item || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
  let list: string;
  if (unique.length === 0) list = anywhere ? "Anywhere" : "";
  else if (unique.length === 1) list = unique[0]!;
  else if (unique.some((item) => item.includes(","))) list = `${unique[0]} +${unique.length - 1}`;
  else if (unique.length === 2) list = remote ? `${unique[0]} or ${unique[1]}` : unique.join(", ");
  else list = `${unique[0]}, ${unique[1]} +${unique.length - 2}`;
  if (remote) return list ? `Remote, ${list === "Anywhere" ? "anywhere" : list}` : "Remote";
  return list || location.replace(JUNK_END, "").trim();
}

// A title for telling repeats apart: displayTitle without a trailing place ("Dental Assistant - Quincy" in Quincy,
// "Account Executive, Canada"), folded.
export function titleKey(title: string, location = ""): string {
  let text = displayTitle(title);
  const where = fold(location);
  for (;;) {
    const tail = /\s*(?:[-–—|,]\s+|\s[-–—]|,)\s*([^-–—|,]*)$/.exec(text);
    const part = tail?.[1]?.trim() ?? "";
    if (!tail || !part || !(placeLike(part, true) || (where && where.includes(fold(part))))) break;
    text = text.slice(0, tail.index);
  }
  return fold(text)
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
}

// ---- Role names (O*NET occupation titles) as people say them.

const ROLE_NAMES: Record<string, string> = {
  "computer or information systems manager": "IT manager",
  "general or operations manager": "Operations manager",
  "computer systems engineers/architect": "Systems engineer or architect",
  "computer systems engineer/architect": "Systems engineer or architect",
  "computer user support specialist": "IT support specialist",
  "first-line supervisor of retail sales workers": "Retail supervisor",
  "customer service representative": "Customer service representative",
};
const KEEP_CASE = /^(?:[A-Z]{2,}s?|[A-Z][a-z]*[A-Z]\w*|iOS)$/;

// "Sales Representative (technical products)" is "Sales representative"; "Business Operations Specialist (other)"
// is "Business operations specialist".
export function plainRole(name: string): string {
  const bare = name
    .replace(/\s*\([^)]*\)/g, "")
    .replace(/,\s*(?:except|all other)\b.*$/i, "")
    .replace(/\s+/g, " ")
    .trim();
  const named = ROLE_NAMES[bare.toLowerCase()];
  if (named) return named;
  return bare
    .split(" ")
    .map((word, i) => (i === 0 || KEEP_CASE.test(word) ? word : word.toLowerCase()))
    .join(" ");
}
