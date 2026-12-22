import { ROLE_FAMILIES } from "@/features/jobs/lib/types";

// The board's kinds of work: the matcher's office kinds (ROLE_FAMILIES), and the rest of working life, which only the
// board names. A job's kind is read from its occupation (kind-of.ts); this file is safe for the browser.

export const FIELD_KINDS = [
  "healthcare",
  "care",
  "education",
  "science",
  "hardware",
  "trades",
  "factory",
  "driving",
  "retail",
  "food",
  "cleaning",
  "security",
  "property",
  "farming",
  "office",
  "media",
  "business",
] as const;
export const WORK_KINDS = [...ROLE_FAMILIES, ...FIELD_KINDS] as const;
export type WorkKind = (typeof WORK_KINDS)[number];

// 1 to 28, so a set of them fits in one 32-bit number; 0 is none.
export const kindCode = (kind: WorkKind): number => WORK_KINDS.indexOf(kind) + 1;
