// Where the job is and where the resume says you are, compared by country only when both say.
import { LOCATION_LINE, NOT_REMOTE, ON_SITE, REMOTE } from "@/features/eligibility/lib/cues";
import {
  findPlaces,
  placeContains,
  type Place,
  type PlaceGroup,
} from "@/features/eligibility/lib/places";
import { jobPlaceTokens } from "@/features/jobs/lib/feed/job-places";

export type WorkType = "remote" | "hybrid" | "onsite";

export type PostPlace = { type: WorkType | null; places: string[]; text: string | null };
export type ResumePlace = { places: string[]; text: string };

const HEADER_LINES = 4;
const MAX_HEADER_WORDS = 10;
const WORK_TYPE_LINE =
  /^(?:work(?:place)?(?: type| model| arrangement)?|remote)\s*[:\-–]\s*(.{2,80})$/i;

function workTypeOf(text: string): WorkType | null {
  if (/\bhybrid\b/i.test(text)) return "hybrid";
  if (REMOTE.test(text) && !NOT_REMOTE.test(text)) return "remote";
  if (ON_SITE.test(text) || NOT_REMOTE.test(text)) return "onsite";
  return null;
}

const placesOf = (text: string) => jobPlaceTokens(text).filter((token) => token !== "*");

// The post's place lines: its location field, a "Location:" line, or a short line under the title.
export function postPlace(jobText: string, location = ""): PostPlace {
  const lines = jobText
    .split(/\r?\n/)
    .map((line) => line.replace(/^[\s#*_>•·-]+|[\s*_]+$/gu, "").trim())
    .filter(Boolean);
  const said: string[] = [];
  if (location.trim()) said.push(location.trim());
  for (const line of lines) {
    const field = LOCATION_LINE.exec(line)?.[1] ?? WORK_TYPE_LINE.exec(line)?.[1];
    if (field) said.push(field.trim());
  }
  if (said.length === 0) {
    for (const line of lines.slice(1, HEADER_LINES)) {
      if (/[.!?:]$/u.test(line) || line.split(/\s+/).length > MAX_HEADER_WORDS) break;
      // "Northwind Payments · Remote (EU)" keeps only its place.
      for (const part of line.split(/\s*[·•|]\s*/)) {
        if (placesOf(part).length > 0 || workTypeOf(part)) said.push(part.trim());
      }
    }
  }
  const text = said.join(" · ");
  const places = said.flatMap(placesOf);
  return {
    type: said.map(workTypeOf).find((type) => type !== null) ?? null,
    places: [...new Set(places)],
    text: text || null,
  };
}

// The resume's place: its parsed location, else a short part of a top line that is only a place.
export function resumePlace(
  location: string,
  topLines: readonly string[] = [],
): ResumePlace | null {
  if (location.trim()) {
    const places = placesOf(location);
    return places.length > 0 ? { places, text: location.trim() } : null;
  }
  // The first line is the name, which can be a place too ("Jordan", "Paris").
  for (const line of topLines.slice(1)) {
    for (const part of line.split(/\s*[|·•]\s*/)) {
      const text = part.trim();
      if (!text || /[@\d/]/.test(text) || text.split(/\s+/).length > 4) continue;
      const found = findPlaces(text, { cities: true });
      const covered = found.reduce((sum, spot) => sum + spot.text.length, 0);
      if (found.length > 0 && covered * 2 >= text.replace(/[\s,]/g, "").length) {
        const places = placesOf(text);
        if (places.length > 0) return { places, text };
      }
    }
  }
  return null;
}

function placeOf(token: string): Place {
  return token.startsWith("g:")
    ? { kind: "group", group: token.slice(2) as PlaceGroup }
    : { kind: "country", code: token };
}

export type PlaceFit = "remote" | "same" | "different";

// Null when the two can't be compared: a post or resume that names no place, an office job with no place.
export function placeFit(post: PostPlace, mine: ResumePlace | null): PlaceFit | null {
  if (!mine) return null;
  if (post.places.length === 0) return post.type === "remote" ? "remote" : null;
  const countries = mine.places.filter((token) => !token.startsWith("g:"));
  if (countries.length === 0) {
    return mine.places.some((token) => post.places.includes(token)) ? "same" : null;
  }
  const inside = post.places.some((token) =>
    countries.some((country) => placeContains(placeOf(token), country)),
  );
  return inside ? "same" : "different";
}
