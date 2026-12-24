import type { Db } from "@/db/client";
import { readTitle } from "../job-titles";
import rawVectors from "@/data/job-titles/vectors.json";
import {
  blendSimilarity,
  encodeTitleVector,
  type TitleCode,
  type WeightedCode,
} from "./title-code";
import { readTitleVectors, TITLE_DIMS, titleVectorKey, type TitleVector } from "./title-vectors";
import type { LookingFor, MatchProfile } from "../types";

// Nothing here runs the model: job titles were embedded at ingest.

type VectorFile = { dims: number; codes: string[]; vectors: string };

function rows(encoded: string, count: number): TitleVector[] {
  const bytes = Buffer.from(encoded, "base64");
  if (bytes.length !== count * TITLE_DIMS) return [];
  return Array.from({ length: count }, (_, i) =>
    encodeTitleVector(new Int8Array(bytes.buffer, bytes.byteOffset + i * TITLE_DIMS, TITLE_DIMS))!,
  );
}

let centres: Map<string, TitleVector> | null = null;

export function occupationVectors(): Map<string, TitleVector> {
  if (centres) return centres;
  const file = rawVectors as VectorFile;
  const list = file.dims === TITLE_DIMS ? rows(file.vectors, file.codes.length) : [];
  centres = new Map(list.map((vector, i) => [file.codes[i]!, vector]));
  return centres;
}

export const SEMANTIC = {
  same: 0.65,
  floor: 0.45,
  explain: 0.55,
  pastWeight: 0.3,
} as const;

export type PersonRole = { parts: WeightedCode[]; title: string };

function titleMeaning(
  title: string,
  stored: ReadonlyMap<string, TitleVector>,
  occupation: string | null = null,
): TitleVector | null {
  const own = stored.get(titleVectorKey(title));
  if (own) return own;
  const code = occupation ?? readTitle(title).occupation;
  return code ? (occupationVectors().get(code) ?? null) : null;
}

export const personTitles = (
  { title }: Pick<LookingFor, "title">,
  profile: Pick<MatchProfile, "titles">,
): string[] => [...new Set([title, ...profile.titles].filter(Boolean))];

export async function personRole(
  db: Db,
  lookingFor: Pick<LookingFor, "title" | "occupation">,
  profile: Pick<MatchProfile, "titles">,
): Promise<PersonRole | null> {
  const titles = personTitles(lookingFor, profile);
  const stored = await readTitleVectors(db, titles.map(titleVectorKey));
  const parts: WeightedCode[] = [];
  const lead = lookingFor.title
    ? titleMeaning(lookingFor.title, stored, lookingFor.occupation)
    : lookingFor.occupation
      ? (occupationVectors().get(lookingFor.occupation) ?? null)
      : null;
  if (lead) parts.push({ code: lead, weight: 1 });
  for (const title of profile.titles) {
    if (title === lookingFor.title) continue;
    const vector = titleMeaning(title, stored);
    if (vector) parts.push({ code: vector, weight: parts.length === 0 ? 1 : SEMANTIC.pastWeight });
  }
  if (!lookingFor.title && !lookingFor.occupation && parts.length === 0) return null;
  return parts.length > 0 ? { parts, title: lookingFor.title || profile.titles[0] || "" } : null;
}

export function sameness(similarity: number): number {
  return Math.max(0, Math.min(1, (similarity - SEMANTIC.floor) / (SEMANTIC.same - SEMANTIC.floor)));
}

export function roleSimilarity(role: PersonRole, code: TitleCode): number {
  return blendSimilarity(role.parts, code);
}
