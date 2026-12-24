import type { RequirementRow } from "@/features/tailor/lib/requirements";

const NAME_WORDS = 4;

type Named = Pick<RequirementRow, "text" | "terms" | "label">;

function shortened(text: string): string {
  const whole = text.trim();
  const part = whole.split(/[,;:(]|\s[–—-]\s/u, 1)[0]?.trim() || whole;
  const words = part.split(/\s+/u);
  return words.length <= NAME_WORDS ? part : `${words.slice(0, NAME_WORDS).join(" ")}…`;
}

export const nameOf = (row: Named): string =>
  row.terms[0]?.trim() || row.label?.trim() || shortened(row.text);

export const asksAbout = (row: Pick<RequirementRow, "status">): boolean =>
  row.status === "missing" || row.status === "listed";
