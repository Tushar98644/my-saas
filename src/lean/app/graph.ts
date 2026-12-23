// Which "use client" modules a page's server components draw, and which of their exports: a page's script holds
// those and what they import, nothing else.
import { existsSync, readFileSync, statSync } from "node:fs";
import path from "node:path";

const SRC = path.join(process.cwd(), "src");
const FROM = /(?:^|\n)\s*(?:import|export)\s+(type\s+)?([^;"'()]*?)\s*from\s*["']([^"']+)["']/g;

export function fileOf(spec: string, importer: string): string | null {
  if (!spec.startsWith("@/") && !spec.startsWith(".")) return null;
  const base = spec.startsWith("@/")
    ? path.join(SRC, spec.slice(2))
    : path.resolve(path.dirname(importer), spec);
  const tries = ["", ".tsx", ".ts", "/index.ts", "/index.tsx"].map((end) => base + end);
  const found = tries.find((file) => existsSync(file) && statSync(file).isFile());
  return found && /\.tsx?$/.test(found) ? found : null;
}

function namesIn(clause: string): string[] {
  const braces = /\{([^}]*)\}/.exec(clause)?.[1] ?? "";
  const named = braces
    .split(",")
    .map((part) => part.trim())
    .filter((part) => part && !part.startsWith("type "))
    .map((part) => part.split(/\s+as\s+/)[0]!);
  const own = clause
    .replace(/\{[^}]*\}/, "")
    .replace(/,/g, " ")
    .trim();
  return own && !own.startsWith("*") ? ["default", ...named] : named;
}

export type ClientParts = Map<string, Set<string>>;

export function clientParts(entries: readonly string[], swapped: (spec: string) => boolean) {
  const parts: ClientParts = new Map();
  const server = new Set<string>();
  const waiting = [...entries];
  for (let file = waiting.pop(); file; file = waiting.pop()) {
    if (server.has(file)) continue;
    server.add(file);
    for (const [, type, clause, spec] of readFileSync(file, "utf8").matchAll(FROM)) {
      if (type || swapped(spec!)) continue;
      const found = fileOf(spec!, file);
      if (!found) continue;
      if (!/^\s*["']use client["']/.test(readFileSync(found, "utf8"))) {
        waiting.push(found);
        continue;
      }
      const names = parts.get(found) ?? new Set();
      for (const name of namesIn(clause!)) names.add(name);
      parts.set(found, names);
    }
  }
  return { parts, server };
}
