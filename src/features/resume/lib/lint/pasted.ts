// How many pasted lines the free bullet checker reads at once.
export const PASTED_LINES_MAX = 20;

// A list marker a resume or word processor puts before a line: "•", "-", "1." or "a)".
const MARKER = /^(?:[-–—•·▪◦●○■□➢➤►▸✓✔*+>]+\s*|\(?(?:\d{1,2}|[a-z])[.)]\s+)/iu;

// The lines a visitor pasted, one per line, without list markers or blank lines.
export function pastedLines(text: string): string[] {
  return text
    .split(/\r\n|[\n\r\u2028\u2029]/u)
    .map((line) => line.trim().replace(MARKER, "").trim())
    .filter((line) => line !== "");
}
