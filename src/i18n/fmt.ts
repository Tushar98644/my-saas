import type { MessageValue } from "./types";

const PLACEHOLDER = /\{(\w+)\}/g;

// Fills {name} placeholders; one without a value stays as written, so a gap shows instead of a crash.
export function fmt(
  template: string,
  values: Readonly<Record<string, MessageValue | undefined>>,
): string {
  return template.replace(PLACEHOLDER, (whole, name: string) => String(values[name] ?? whole));
}

export function placeholdersOf(template: string): string[] {
  return [...template.matchAll(PLACEHOLDER)].map(([, name = ""]) => name);
}
