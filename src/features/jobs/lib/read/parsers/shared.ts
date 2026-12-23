import { z } from "zod";
import {
  countryName,
  findPlaces,
  isCountryCode,
  placeContains,
} from "@/features/eligibility/lib/places";
import { toTime } from "@/features/jobs/lib/posting/posting";
import { jobPlaceTokens } from "@/features/jobs/lib/facts/job-places";
import { workplaceLabel } from "@/features/jobs/lib/facts/workplace";
import type { WorkKind } from "@/features/board/lib/kinds";
import type { Pay } from "@/features/jobs/lib/facts/pay";
import type { StatedType } from "@/features/jobs/lib/facts/job-type";
import type { Seniority } from "@/features/jobs/lib/types";

export { typeFrom } from "@/features/jobs/lib/facts/job-type";
export { FeedShapeError } from "../careers";

export type RawJob = {
  externalId: string;
  company: string;
  title: string;
  location: string;
  remote: boolean;
  employmentType: StatedType | null;
  postedAt: number | null;
  validThrough: number | null;
  url: string;
  text: string;
  // The text is only the post's start, all its source's list gives.
  excerpt?: boolean;
  seniority?: Seniority | null;
  // The kind of work the source itself states (official-kinds.ts), for a title that names none. Coded: it is an
  // occupation's own code, surer than a title read in a language the rules know little of.
  work?: { kind: WorkKind; coded?: boolean };
  // The pay range from the source's own salary fields (pay.ts payFromFields). Absent: normalize reads the text; null:
  // the source's fields say the text's figure is no range (a lower bound only), so nothing is read.
  pay?: Pay | null;
  // What the hash reads instead of the fields, for a source whose list has no post (Workday).
  hashKey?: string;
  // A list entry without its post: it keeps a stored job seen, and never adds or rewrites one.
  listingOnly?: boolean;
};

export const nullishString = z.string().nullish();

export function httpsLink(value: string | null | undefined): string | null {
  try {
    const url = new URL(value ?? "");
    return url.protocol === "https:" || url.protocol === "http:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export function joinLocation(parts: readonly (string | null | undefined)[]): string {
  const clean = parts.map((part) => part?.trim()).filter((part): part is string => Boolean(part));
  return [...new Set(clean)].join(" · ");
}

export const REMOTE_WORDS = /\b(?:remote|anywhere|distributed|work from home)\b/i;

// A job's places, led by what the board's own workplace field says: "Hybrid · Berlin". The field beats the places' words.
export function placed(
  field: string | null | undefined,
  places: readonly (string | null | undefined)[],
): Pick<RawJob, "location" | "remote"> {
  const label = workplaceLabel(field);
  const named = REMOTE_WORDS.test(places.join(" · "));
  return {
    location: joinLocation([label === "Remote" && named ? null : label, ...places]),
    remote: label ? label === "Remote" : named,
  };
}

export function eachItem<T>(items: readonly unknown[], schema: z.ZodType<T>): T[] {
  return items.flatMap((item) => {
    const parsed = schema.safeParse(item);
    return parsed.success ? [parsed.data] : [];
  });
}

// "Associate" is left out: on LinkedIn's scale it is a step above entry level, and a third of such posts ask for years.
const BOARD_LEVELS: Record<string, Seniority> = {
  internship: "intern",
  student: "intern",
  student_college: "intern",
  "entry level": "junior",
  entry_level: "junior",
  "entry-level": "junior",
  mid_level: "mid",
  "mid level": "mid",
  director: "director",
  executive: "director",
  manager: "lead",
};

export const levelFrom = (value: string | null | undefined): Seniority | null =>
  BOARD_LEVELS[(value ?? "").trim().toLowerCase()] ?? null;

export const epochSeconds = (value: number | null | undefined) =>
  typeof value === "number" && value > 0 ? toTime(value * 1000) : null;

// A place with its country named once, from a feed's ISO code: "Plano, TX" + "US" is "Plano, TX, United States";
// the country alone when the post names no town.
export function placeWithCountry(place: string, code: string | null | undefined): string {
  const iso = code?.trim().toUpperCase() ?? "";
  if (!isCountryCode(iso)) return place;
  if (!place) return countryName(iso);
  const named = findPlaces(place, { cities: true }).some(
    (spot) => spot.place.kind === "country" && placeContains(spot.place, iso),
  );
  return named ? place : `${place}, ${countryName(iso)}`;
}

// A post that names no place is in the employer's one country, so it shows only to people who can work there.
export function withPlace(raws: RawJob[], place: string | undefined): RawJob[] {
  if (!place) return raws;
  return raws.map((raw) =>
    jobPlaceTokens(raw.location).some((token) => token !== "*")
      ? raw
      : { ...raw, location: joinLocation([raw.location, place]) },
  );
}
