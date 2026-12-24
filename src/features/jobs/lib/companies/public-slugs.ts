import { companyKey } from "../facts/visa";
import { ROLE_FAMILIES, type RoleFamily } from "../types";

// Apart from public-pages.ts, whose database code a page that is only read never needs.
export const FAMILY_SLUGS: Record<RoleFamily, string> = {
  engineering: "engineering",
  data: "data",
  design: "design",
  product: "product",
  marketing: "marketing",
  sales: "sales",
  support: "customer-support",
  operations: "operations",
  people: "recruiting",
  finance: "finance",
  legal: "legal",
};

export const familyBySlug = (slug: string): RoleFamily | null =>
  ROLE_FAMILIES.find((family) => FAMILY_SLUGS[family] === slug) ?? null;

const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

export function companySlug(name: string): string {
  return companyKey(plainName(name))
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80)
    .replace(/-+$/, "");
}

const ENTITIES: Record<string, string> = {
  amp: "&",
  quot: '"',
  apos: "'",
  lt: "<",
  gt: ">",
  nbsp: " ",
};

// Some feeds send names still HTML-escaped ("hims &#038; hers"); pages show them as written.
export function plainName(name: string): string {
  return name
    .replace(/&#(\d{1,6});/g, (_, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]{1,6});/gi, (_, code: string) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&(amp|quot|apos|lt|gt|nbsp);/g, (_, entity: string) => ENTITIES[entity] ?? "")
    .trim();
}

export const isSlug = (value: string): boolean => value.length <= 80 && SLUG.test(value);

export const indexable = (n: number) => n > 0;

export function slugify(text: string): string {
  return text
    .normalize("NFKD")
    .replace(/\p{M}+/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
