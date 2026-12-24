import HEADINGS from "@/data/resume/headings.json";
import type { ExtraKind, SectionKey } from "./schema";

type HeadingKind = SectionKey | "other";

export type HeadingLanguage = {
  phrases: Partial<Record<HeadingKind, string>>;
  heads: Partial<Record<HeadingKind, string>>;
  modifiers: string;
  weak: string;
  extras: Partial<Record<ExtraKind, string>>;
  extraHeads: Partial<Record<ExtraKind | "null", string>>;
  dropped: string;
};

export const HEADING_LANGUAGES: readonly HeadingLanguage[] = Object.values(HEADINGS);
