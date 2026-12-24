// A page starts at a heading followed by a blank line and "Page: <its address>".

const HEADING = /^(#{2,6}) (.+)$/;
const PAGE_LINE = /^Page: (\S+)$/;

type Start = { index: number; level: number; title: string; url: string };

function pageStarts(lines: readonly string[]): Start[] {
  return lines.flatMap((line, index) => {
    const heading = HEADING.exec(line);
    const page = PAGE_LINE.exec(lines[index + 2] ?? "");
    if (!heading || !page || lines[index + 1] !== "") return [];
    return [{ index, level: heading[1]!.length, title: heading[2]!, url: page[1]! }];
  });
}

function pathOf(url: string, base: string): string | null {
  const origin = base.replace(/\/+$/, "");
  if (/[#?]/.test(url)) return null;
  if (url === origin) return "/";
  return url.startsWith(`${origin}/`) ? url.slice(origin.length) : null;
}

export function pageMarkdown(fullText: string, base: string): Map<string, string> {
  const lines = fullText.split("\n");
  // A Page: line with a #part points into another page, so its heading stays inside that page.
  const starts = pageStarts(lines).filter((start) => pathOf(start.url, base) !== null);
  const startAt = new Set(starts.map((start) => start.index));
  const pages = new Map<string, string>();
  for (const start of starts) {
    const path = pathOf(start.url, base)!;
    if (pages.has(path)) continue;
    let end = start.index + 1;
    for (; end < lines.length; end++) {
      if (startAt.has(end)) break;
      const heading = HEADING.exec(lines[end]!);
      if (heading && heading[1]!.length <= start.level) break;
    }
    const shift = start.level - 1;
    const body = lines.slice(start.index + 1, end).map((line) => {
      const heading = HEADING.exec(line);
      return heading
        ? `${"#".repeat(Math.max(2, heading[1]!.length - shift))} ${heading[2]}`
        : line;
    });
    const text = [`# ${start.title}`, ...body].join("\n").trimEnd();
    pages.set(
      path,
      `${text}\n\nFrom Otto Sensei's full text: ${base.replace(/\/+$/, "")}/llms-full.txt\n`,
    );
  }
  return pages;
}
