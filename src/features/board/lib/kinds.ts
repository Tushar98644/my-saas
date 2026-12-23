import { ROLE_FAMILIES } from "@/features/jobs/lib/types";

// The board's kinds of work: the matcher's office kinds (ROLE_FAMILIES), and the rest of working life, which only the
// board names. A job's kind is read from its occupation (kind-of.ts); this file is safe for the browser. The list
// follows what other boards do (Adzuna, Google's job search, Indeed; 2026-12-24): software and other engineering apart,
// business with operations, design with media and arts.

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
  "personal",
] as const;
// "other": no title, field or model tells it, such as a general application.
export const WORK_KINDS = [...ROLE_FAMILIES, ...FIELD_KINDS, "other"] as const;
export type WorkKind = (typeof WORK_KINDS)[number];

// 1 to 28, so a set of them fits in one 32-bit number; 0 is none. A job whose occupation nobody knows keeps its kind
// as this code (packs.ts family): a new kind goes just before "other", and none is moved.
export const kindCode = (kind: WorkKind): number => WORK_KINDS.indexOf(kind) + 1;
export const OTHER = kindCode("other");
// For lists by number of jobs: "other" comes last whatever its number.
export const byJobs = (jobs: Partial<Record<WorkKind, number>>) => (a: WorkKind, b: WorkKind) =>
  Number(a === "other") - Number(b === "other") || (jobs[b] ?? 0) - (jobs[a] ?? 0);

// What a visitor picks from first, in this order; the kinds lie inside (SEEK's two levels, 2026-12-24). Each kind is in
// one group. A group's name stands for all of its kinds in an address: "role=tech"; one of a single kind has its name.
export const KIND_GROUPS = {
  tech: ["engineering", "data", "product"],
  corporate: ["operations", "finance", "office", "people", "legal", "property"],
  commercial: ["sales", "support", "marketing", "design"],
  health: ["healthcare", "care"],
  hardware: ["hardware"],
  industry: ["trades", "factory"],
  service: ["driving", "retail", "food", "cleaning", "security", "farming", "personal"],
  learning: ["education", "science"],
  other: ["other"],
} as const satisfies Record<string, readonly WorkKind[]>;
export type KindGroup = keyof typeof KIND_GROUPS;
export const GROUP_NAMES = Object.keys(KIND_GROUPS) as KindGroup[];
export const kindsIn = (group: KindGroup): readonly WorkKind[] => KIND_GROUPS[group];

// Kinds that were merged into another one: links and saved searches still name them.
const MERGED: Readonly<Record<string, WorkKind>> = { business: "operations", media: "design" };
// The kinds a list of names in an address stands for; a name nobody knows stays as it is.
export const kindsNamed = (names: readonly string[]): string[] => [
  ...new Set(
    names.flatMap((name): readonly string[] =>
      Object.hasOwn(KIND_GROUPS, name) ? kindsIn(name as KindGroup) : [MERGED[name] ?? name],
    ),
  ),
];
// And back, shortest: a group with all of its kinds by its own name.
export function namesOfKinds(kinds: readonly string[]): (KindGroup | WorkKind)[] {
  const whole = GROUP_NAMES.filter((group) => kindsIn(group).every((kind) => kinds.includes(kind)));
  const inside = new Set<string>(whole.flatMap(kindsIn));
  return [...whole, ...(kinds.filter((kind) => !inside.has(kind)) as WorkKind[])].sort();
}
