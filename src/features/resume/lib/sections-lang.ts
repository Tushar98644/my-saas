import HEADINGS from "@/data/resume/headings.json";
import type { ExtraKind, SectionKey } from "./schema";

// English, Spanish, Portuguese, French and German words for the import parser in sections.ts.
// English comes first, so it wins a tie.

type HeadingKind = SectionKey | "other";

export type HeadingLanguage = {
  phrases: Partial<Record<HeadingKind, string>>;
  heads: Partial<Record<HeadingKind, string>>;
  modifiers: string;
  // Generic one-word headings that count only in capitals or with a colon.
  weak: string;
  extras: Partial<Record<ExtraKind, string>>;
  extraHeads: Partial<Record<ExtraKind | "null", string>>;
  dropped: string;
};

export const HEADING_LANGUAGES: readonly HeadingLanguage[] = Object.values(HEADINGS);
