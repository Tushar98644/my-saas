import { ROLE_FAMILIES, ROLE_LABELS } from "@/lib/job-feed/types";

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
export type FieldKind = (typeof FIELD_KINDS)[number];

export const WORK_KINDS = [...ROLE_FAMILIES, ...FIELD_KINDS] as const;
export type WorkKind = (typeof WORK_KINDS)[number];

export const KIND_LABELS: Record<WorkKind, string> = {
  ...ROLE_LABELS,
  engineering: "Software and IT",
  healthcare: "Healthcare",
  care: "Care and social work",
  education: "Teaching and education",
  science: "Science and research",
  hardware: "Engineering, not software",
  trades: "Construction and repair",
  factory: "Factory and production",
  driving: "Driving and warehouse",
  retail: "Shops and retail",
  food: "Food and hotels",
  cleaning: "Cleaning and grounds",
  security: "Security and safety",
  property: "Real estate",
  farming: "Farming and animals",
  office: "Office and admin",
  media: "Writing, media and arts",
  business: "Business and management",
};

// 1 to 28, so a set of them fits in one 32-bit number; 0 is none.
export const kindCode = (kind: WorkKind): number => WORK_KINDS.indexOf(kind) + 1;

// A kind inside a sentence: "software and IT", "HR and recruiting".
export const kindInText = (kind: WorkKind): string =>
  KIND_LABELS[kind].replace(/^[A-Z](?![A-Z])/, (first) => first.toLowerCase());
