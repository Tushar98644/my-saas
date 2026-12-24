// No code imports, and a relative path: next.config.ts reads the slugs.
import ROLES from "../../../../data/jobs/list-roles.json";

export type Subject = {
  slug: string;
  name: string;
  params: Readonly<Record<string, string>>;
  field: Field | "kind";
  under?: Under;
};
export type Under = "visa-sponsorship" | "startups";

export const FIELDS = [
  "Software and data",
  "Health and care",
  "Sales and marketing",
  "Business and finance",
  "Office and support",
  "Engineering and trades",
  "Shops, food and driving",
  "Teaching, science and design",
] as const;
export type Field = (typeof FIELDS)[number];

export const slugify = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

export const ROLE_SUBJECTS: readonly Subject[] = FIELDS.flatMap((field) =>
  ROLES[field].map((name) => ({
    slug: slugify(name),
    name,
    params: { q: name.toLowerCase() },
    field,
  })),
);

export const KIND_SUBJECTS: readonly Subject[] = [
  { slug: "in", name: "", params: {}, field: "kind" },
  { slug: "remote", name: "Remote", params: { workplace: "remote" }, field: "kind" },
  { slug: "visa-sponsorship", name: "Visa sponsorship", params: { visa: "1" }, field: "kind" },
  { slug: "entry-level", name: "Entry-level", params: { level: "junior" }, field: "kind" },
  { slug: "internships", name: "Internships", params: { level: "intern" }, field: "kind" },
  { slug: "part-time", name: "Part-time", params: { type: "part_time" }, field: "kind" },
  { slug: "startups", name: "Startup", params: { startup: "1" }, field: "kind" },
];

// Each lies under its kind, so the pattern of every subject in next.config.ts stays short.
const under = (kind: Under, subjects: readonly Subject[]): Subject[] => {
  const { params } = KIND_SUBJECTS.find(({ slug }) => slug === kind)!;
  return subjects.map((subject) => ({
    ...subject,
    params: { ...subject.params, ...params },
    under: kind,
  }));
};
export const UNDER_SUBJECTS: readonly Subject[] = [
  ...under("visa-sponsorship", [KIND_SUBJECTS.at(-1)!, ...ROLE_SUBJECTS]),
  ...under("startups", ROLE_SUBJECTS),
];

export const REMOTE_PREFIX = "remote-";
