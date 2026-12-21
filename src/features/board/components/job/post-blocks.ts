// A job post's plain text as headings, lists and paragraphs, so it can be read at a glance. Nothing is added,
// removed or reworded.
export type PostBlock =
  | { kind: "head"; text: string }
  | { kind: "text"; text: string }
  | { kind: "list"; items: string[] };

const BULLET = /^\s*(?:[-*•·‣▪●○–]|\d{1,2}[.)])\s+(?=\S)/;
const HEAD_MAX = 70;

const readsAsHeading = (line: string) =>
  line.length <= HEAD_MAX &&
  line.split(/\s+/).length <= 10 &&
  !/[.!;,…]$/.test(line) &&
  !/https?:|@|^[\d\s$€£.,–-]+$/.test(line);

export function postBlocks(text: string): PostBlock[] {
  const out: PostBlock[] = [];
  const parts = text
    .replace(/\r/g, "")
    .trim()
    .split(/\n\s*\n/);
  parts.forEach((part, at) => {
    const lines = part
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean);
    lines.forEach((line, i) => {
      const last = out.at(-1);
      if (BULLET.test(line)) {
        const item = line.replace(BULLET, "");
        if (last?.kind === "list") last.items.push(item);
        else out.push({ kind: "list", items: [item] });
        return;
      }
      // A heading starts its part and has something under it.
      const followed = i + 1 < lines.length || at + 1 < parts.length;
      if (i === 0 && followed && readsAsHeading(line))
        out.push({ kind: "head", text: line.replace(/\s*:$/, "") });
      else if (i > 0 && last?.kind === "text") last.text += `\n${line}`;
      else out.push({ kind: "text", text: line });
    });
  });
  return out;
}
