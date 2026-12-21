import type { RequirementRow } from "@/features/tailor/lib/requirements";

const NAME_WORDS = 4;

type Named = Pick<RequirementRow, "text" | "terms" | "label">;

// A whole requirement cut down to a chip: its first part, then its first words.
function shortened(text: string): string {
  const whole = text.trim();
  const part = whole.split(/[,;:(]|\s[–—-]\s/u, 1)[0]?.trim() || whole;
  const words = part.split(/\s+/u);
  return words.length <= NAME_WORDS ? part : `${words.slice(0, NAME_WORDS).join(" ")}…`;
}

// What a requirement goes by on its chip and in its question: the skill it names, else its short name.
export const nameOf = (row: Named): string =>
  row.terms[0]?.trim() || row.label?.trim() || shortened(row.text);

// Nothing on the resume shows it yet, so it's worth asking the person about.
export const asksAbout = (row: Pick<RequirementRow, "status">): boolean =>
  row.status === "missing" || row.status === "listed";
