import { decodeEntities } from "@/features/jobs/lib/posting/html";

export function xmlText(raw: string): string {
  const cdata = /^\s*<!\[CDATA\[([\s\S]*?)\]\]>\s*$/.exec(raw);
  return cdata ? cdata[1]! : decodeEntities(raw);
}

// attributes: the tag may carry some, as Atom's and Zoho's do.
export function xmlField(block: string, tag: string, attributes = false): string | null {
  const open = attributes ? `<${tag}(?:\\s[^>]*)?>` : `<${tag}>`;
  const match = new RegExp(`${open}([\\s\\S]*?)</${tag}>`).exec(block);
  return match ? xmlText(match[1]!).trim() : null;
}
