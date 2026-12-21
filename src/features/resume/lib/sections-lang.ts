import HEADINGS from "@/data/resume/headings.json";
import type { ExtraKind, SectionKey } from "./schema";

// Spanish, Portuguese, French and German words for the import parser in sections.ts.

type HeadingKind = SectionKey | "other";

export type HeadingLanguage = {
  phrases: Partial<Record<HeadingKind, readonly string[]>>;
  heads: Readonly<Record<string, HeadingKind>>;
  modifiers: string;
  // Generic one-word headings that count only in capitals or with a colon.
  weak: string;
  extras: Partial<Record<ExtraKind, readonly string[]>>;
  extraHeads: Readonly<Record<string, ExtraKind | null>>;
  dropped: readonly string[];
};

export const HEADING_LANGUAGES = Object.values(HEADINGS) as unknown as readonly HeadingLanguage[];
