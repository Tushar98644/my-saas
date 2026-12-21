import type { Inline } from "./types";

export type InlinePart =
  | { kind: "text"; text: string }
  | { kind: "strong"; text: string }
  | { kind: "link"; text: string; href: string };

const TOKEN = /\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;

// An article's inline text as runs of plain words, bold words and links.
export function inlineParts(text: Inline): InlinePart[] {
  const parts: InlinePart[] = [];
  let at = 0;
  for (const match of text.matchAll(TOKEN)) {
    if (match.index > at) parts.push({ kind: "text", text: text.slice(at, match.index) });
    const [, strong, label, href] = match;
    if (strong !== undefined) parts.push({ kind: "strong", text: strong });
    else parts.push({ kind: "link", text: label ?? "", href: href ?? "" });
    at = match.index + match[0].length;
  }
  if (at < text.length) parts.push({ kind: "text", text: text.slice(at) });
  return parts;
}

// The words a reader sees, for JSON-LD, the feed and llms-full.txt.
export function inlineText(text: Inline): string {
  return inlineParts(text)
    .map((part) => part.text)
    .join("");
}

export function inlineLinks(text: Inline): string[] {
  return inlineParts(text).flatMap((part) => (part.kind === "link" ? [part.href] : []));
}
