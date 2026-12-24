export const PASTED_LINES_MAX = 20;

const MARKER = /^(?:[-–—•·▪◦●○■□➢➤►▸✓✔*+>]+\s*|\(?(?:\d{1,2}|[a-z])[.)]\s+)/iu;

export function pastedLines(text: string): string[] {
  return text
    .split(/\r\n|[\n\r\u2028\u2029]/u)
    .map((line) => line.trim().replace(MARKER, "").trim())
    .filter((line) => line !== "");
}
