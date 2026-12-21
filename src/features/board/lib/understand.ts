import { countryName } from "@/features/eligibility/lib/places";
import { citiesNamed, cityKey } from "@/features/jobs/lib/geo/cities";
import { areaNamed, cityNameOf } from "@/features/jobs/lib/geo/geocode";
import { searchWords } from "@/features/jobs/lib/match/search-words";
import type { BoardQuery } from "./query";
import { citiesOf, countryCodeOf, placeLabel, type Prepared } from "./search";
import { suggestIndexFor, type SuggestIndex } from "./suggest-index";

// "nurse london" in the one search box: the role, and the place it ends with. `where` is what the place box would
// hold; `typed` is the place as it was typed.
export type Understood = { what: string; where: string; typed: string };

// The longest place worth reading: "san francisco bay area", "new york new york".
const MAX_PLACE_WORDS = 4;
// Two letters are more often a word or a short form ("it", "pr") than a country; these are said as they are.
const SHORT_COUNTRIES = new Set(["us", "uk"]);
// A place whose name is also a word in job titles ("Mobile", "Reading") is one only when it's a city this big.
const SURE_POP = 500_000;
const JOINING = /(?:\s+(?:jobs?|roles?|in|near|around|at))+$/;

// The place these words name, whole, as the place box would hold it; null when they name none. Of cities that share a
// name, the one with the most people.
function placeOf(words: readonly string[], index: SuggestIndex): string | null {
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
    if (words.length === 1 && index.roleWords.has(key) && city.pop < SURE_POP) return null;
    return placeLabel(city.id);
  }
  // With its state, province or country after it: "portland or", "london ontario", "berlin germany".
  for (let at = words.length - 1; at > 0; at--) {
    const rest = words.slice(at).join(" ");
    if (!areaNamed(cityKey(rest)) && !countryCodeOf(rest)) continue;
    const found = citiesOf(cityKey(words.slice(0, at).join(" ")), rest).cities[0];
    if (found) return placeLabel(found.id);
  }
  return null;
}

// A query with no place of its own that ends with one, split in two. Null when the words belong together: a job title,
// a company's name or a longer place ("chief of staff", "bank of london", "new london").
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
  const index = suggestIndexFor(prep);
  if (index.roles.has(searchWords(words.join(" ")))) return null;
  for (let size = Math.min(MAX_PLACE_WORDS, words.length); size >= 1; size--) {
    const tail = words.slice(-size);
    const where = placeOf(tail, index);
    if (!where) continue;
    // The whole query is a place: nothing to split.
    if (size === words.length) return null;
    // Longer ends of the query that name a company hold the place's word: "nurse bank of london".
    for (let more = size + 1; more <= words.length; more++)
      if (index.companyStarts.has(searchWords(words.slice(-more).join(" ")))) return null;
    const what = ` ${words.slice(0, -size).join(" ")}`.replace(JOINING, "").trim();
    return what && searchWords(what) ? { what, where, typed: tail.join(" ") } : null;
  }
  return null;
}
