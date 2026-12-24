import { ROLE_FAMILIES } from "@/features/jobs/lib/types";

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
export const WORK_KINDS = [...ROLE_FAMILIES, ...FIELD_KINDS, "other"] as const;
export type WorkKind = (typeof WORK_KINDS)[number];

// Stored in the packs: a new kind goes just before "other", and none is moved. At most 31 fit.
export const kindCode = (kind: WorkKind): number => WORK_KINDS.indexOf(kind) + 1;
export const OTHER = kindCode("other");
export const byJobs = (jobs: Partial<Record<WorkKind, number>>) => (a: WorkKind, b: WorkKind) =>
  Number(a === "other") - Number(b === "other") || (jobs[b] ?? 0) - (jobs[a] ?? 0);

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

// Merged into another kind: links and saved searches still name them.
const MERGED: Readonly<Record<string, WorkKind>> = { business: "operations", media: "design" };
export const kindsNamed = (names: readonly string[]): string[] => [
  ...new Set(
    names.flatMap((name): readonly string[] =>
      Object.hasOwn(KIND_GROUPS, name) ? kindsIn(name as KindGroup) : [MERGED[name] ?? name],
    ),
  ),
];
export function namesOfKinds(kinds: readonly string[]): (KindGroup | WorkKind)[] {
  const whole = GROUP_NAMES.filter((group) => kindsIn(group).every((kind) => kinds.includes(kind)));
  const inside = new Set<string>(whole.flatMap(kindsIn));
  return [...whole, ...(kinds.filter((kind) => !inside.has(kind)) as WorkKind[])].sort();
}
