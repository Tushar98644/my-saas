import { countryName } from "@/features/eligibility/lib/places";
import { citiesNamed, cityKey } from "@/features/jobs/lib/geo/cities";
import { areaNamed, cityNameOf } from "@/features/jobs/lib/geo/geocode";
import { searchWords } from "@/features/jobs/lib/match/search-words";
import type { BoardQuery } from "./query";
import { citiesOf, countryCodeOf, placeLabel, type Prepared } from "./search";
import { knownRoles, startsCompany } from "./suggest-index";

export type Understood = { what: string; where: string; typed: string };

const MAX_PLACE_WORDS = 4;
// Two letters are more often a word ("it", "pr") than a country; these are said as they are.
const SHORT_COUNTRIES = new Set(["us", "uk"]);
// A place whose name is also a word in job titles ("Mobile", "Reading") must be this big.
const SURE_POP = 500_000;
const JOINING = /(?:\s+(?:jobs?|roles?|in|near|around|at))+$/;

function placeOf(words: readonly string[]): string | null {
  const text = words.join(" ");
  const key = cityKey(text);
  if (!key) return null;
  if (key === "remote") return "Remote";
  if (key.length > 2 || SHORT_COUNTRIES.has(key)) {
    const code = countryCodeOf(key);
    if (code) return countryName(code);
  }
  if (key.length <= 2 && cityNameOf(key) === key) return null;
  const [city] = citiesNamed(cityNameOf(key));
  if (city) {
    if (words.length === 1 && knownRoles().words.has(key) && city.pop < SURE_POP) return null;
    return placeLabel(city.id);
  }
  for (let at = words.length - 1; at > 0; at--) {
    const rest = words.slice(at).join(" ");
    if (!areaNamed(cityKey(rest)) && !countryCodeOf(rest)) continue;
    const found = citiesOf(cityKey(words.slice(0, at).join(" ")), rest).cities[0];
    if (found) return placeLabel(found.id);
  }
  return null;
}

// Null when the words belong together: "chief of staff", "bank of london", "new london".
export function understand(
  prep: Prepared,
  query: Pick<BoardQuery, "q" | "where">,
): Understood | null {
  if (query.where.trim()) return null;
  const words = query.q
    .replace(/[\s,]+/g, " ")
    .trim()
    .split(" ");
  if (words.length < 2) return null;
  if (knownRoles().roles.has(searchWords(words.join(" ")))) return null;
  for (let size = Math.min(MAX_PLACE_WORDS, words.length); size >= 1; size--) {
    const tail = words.slice(-size);
    const where = placeOf(tail);
    if (!where) continue;
    if (size === words.length) return null;
    for (let more = size + 1; more <= words.length; more++)
      if (startsCompany(prep, searchWords(words.slice(-more).join(" ")))) return null;
    const what = ` ${words.slice(0, -size).join(" ")}`.replace(JOINING, "").trim();
    return what && searchWords(what) ? { what, where, typed: tail.join(" ") } : null;
  }
  return null;
}
