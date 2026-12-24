import englishWords from "@/data/texts/en/jobs-shared.json";
import {
  COUNTRY_CODES,
  countryName,
  placeContains,
  type PlaceGroup,
} from "@/features/eligibility/lib/places";
import { PLACE_GROUPS, type PlaceChoice } from "../types";

// Kept apart from the roles: the extension reads places only, and the roles bring every job-title list along.
export type JobsSharedWords = typeof englishWords;
export const ENGLISH_JOBS_SHARED: JobsSharedWords = englishWords;

export type RegionName = (code: string) => string;
const SHORT_COUNTRY: Record<string, string> = { US: "US", GB: "UK", AE: "UAE" };
export const englishRegion: RegionName = (code) => SHORT_COUNTRY[code] ?? countryName(code);

export function placeLabel(
  choice: PlaceChoice,
  words: JobsSharedWords = englishWords,
  regionName: RegionName = englishRegion,
): string {
  if (choice === "anywhere") return words.anywhere;
  if (choice.startsWith("g:"))
    return words.groups[choice.slice(2) as (typeof PLACE_GROUPS)[number]];
  return regionName(choice.slice(2));
}

const members = new Map<PlaceGroup, Set<string>>();
function membersOf(group: PlaceGroup): Set<string> {
  let set = members.get(group);
  if (!set) {
    set = new Set(COUNTRY_CODES.filter((code) => placeContains({ kind: "group", group }, code)));
    members.set(group, set);
  }
  return set;
}

const ALL_GROUPS: readonly PlaceGroup[] = [...PLACE_GROUPS, "americas"];

export function acceptedPlaces(choice: PlaceChoice): string[] | null {
  if (choice === "anywhere") return null;
  const countries = choice.startsWith("c:")
    ? new Set([choice.slice(2)])
    : membersOf(choice.slice(2) as PlaceGroup);
  if (choice === "c:US")
    for (const code of COUNTRY_CODES)
      if (placeContains({ kind: "country", code: "US" }, code)) countries.add(code);
  const out = new Set<string>(["*", ...countries]);
  for (const group of ALL_GROUPS) {
    const inside = membersOf(group);
    if ([...countries].some((code) => inside.has(code))) out.add(`g:${group}`);
  }
  return [...out].sort();
}

export type PlaceFit = "match" | "unknown" | "miss";

export function placeFit(
  jobTokens: readonly string[],
  accepted: readonly string[] | null,
): PlaceFit {
  if (accepted === null || jobTokens.length === 0) return "unknown";
  const set = new Set(accepted);
  return jobTokens.some((token) => set.has(token)) ? "match" : "miss";
}
